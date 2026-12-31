"use server";

import { or, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { safePath } from "@/lib/auth/safe-path";
import { createSession, destroyAllSessions, destroySession, getCurrentUser } from "@/lib/auth/session";
import { uniqueViolation } from "@/lib/db-errors";
import { format } from "@/lib/format";
import { getDictionary } from "@/lib/i18n";
import { clientIp, rateLimit, type RateLimitResult } from "@/lib/rate-limit";
import { type FormState, loginSchema, registerSchema } from "@/lib/validation/auth";
import { toFieldErrors } from "@/lib/validation/form";

const field = (data: FormData, name: string) => {
  const value = data.get(name);
  return typeof value === "string" ? value : "";
};

const limitMessage = async (result: Extract<RateLimitResult, { allowed: false }>) =>
  format((await getDictionary()).errors.rateLimited, { minutes: result.retryAfterMinutes });

export async function registerAction(_previous: FormState, data: FormData): Promise<FormState> {
  const values = { username: field(data, "username"), email: field(data, "email") };
  const parsed = registerSchema.safeParse({ ...values, password: field(data, "password") });
  if (!parsed.success) return { values, fieldErrors: toFieldErrors(parsed.error) };

  const limit = await rateLimit(`register:${await clientIp()}`, 10, 60);
  if (!limit.allowed) return { values, message: await limitMessage(limit) };

  const { username, email, password } = parsed.data;
  let userId: string;
  try {
    const [created] = await getDb()
      .insert(users)
      .values({ username, email, passwordHash: await hashPassword(password) })
      .returning({ id: users.id });
    if (!created) throw new Error("El alta no devolvió ningún usuario");
    userId = created.id;
  } catch (error) {
    const constraint = uniqueViolation(error);
    if (constraint === "users_username_key") return { values, fieldErrors: { username: "usernameTaken" } };
    if (constraint === "users_email_key") return { values, fieldErrors: { email: "emailTaken" } };
    throw error;
  }

  await createSession(userId);
  redirect(safePath(data.get("next")));
}

export async function loginAction(_previous: FormState, data: FormData): Promise<FormState> {
  const values = { identifier: field(data, "identifier") };
  const parsed = loginSchema.safeParse({ ...values, password: field(data, "password") });
  if (!parsed.success) return { values, fieldErrors: toFieldErrors(parsed.error) };

  // Un límite estricto por IP y cuenta, y otro más amplio por cuenta que frena
  // los ataques repartidos entre muchas IP.
  const { identifier, password } = parsed.data;
  const byIp = await rateLimit(`login:${await clientIp()}:${identifier}`, 8, 15);
  if (!byIp.allowed) return { values, message: await limitMessage(byIp) };
  const byAccount = await rateLimit(`login:${identifier}`, 50, 15);
  if (!byAccount.allowed) return { values, message: await limitMessage(byAccount) };

  const [user] = await getDb()
    .select({ id: users.id, passwordHash: users.passwordHash })
    .from(users)
    .where(or(sql`lower(${users.email}) = ${identifier}`, sql`lower(${users.username}) = ${identifier}`));

  if (!(await verifyPassword(user?.passwordHash, password)) || !user) {
    return { values, message: (await getDictionary()).errors.credentials };
  }

  await createSession(user.id);
  redirect(safePath(data.get("next")));
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/");
}

export async function logoutAllAction(): Promise<void> {
  const user = await getCurrentUser();
  if (user) await destroyAllSessions(user.id);
  redirect("/login");
}
