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
import {
  deleteAccountSchema,
  type FormState,
  loginSchema,
  passwordSchema,
  registerSchema,
  resetSchema,
} from "@/lib/validation/auth";
import { toFieldErrors } from "@/lib/validation/form";
import { deleteAccount, getPasswordHash, isResetValid, resetPassword, setPassword } from "./account-security";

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
    if (!created) throw new Error("Signing up didn't return a user");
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

  // A strict limit per IP and account, and a wider one per account that slows down attacks
  // spread across many IPs.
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

// --- Password and leaving --------------------------------------------------

export async function resetPasswordAction(_previous: FormState, data: FormData): Promise<FormState> {
  const parsed = resetSchema.safeParse({ token: field(data, "token"), password: field(data, "password") });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  const limit = await rateLimit(`reset:${await clientIp()}`, 20, 60);
  if (!limit.allowed) return { message: await limitMessage(limit) };

  const { token, password } = parsed.data;
  // Hashing the password is expensive: first check whether the link works.
  const userId = (await isResetValid(token)) && (await resetPassword(token, await hashPassword(password)));
  if (!userId) return { message: (await getDictionary()).auth.resetInvalid };
  await createSession(userId);
  redirect("/settings?done=password");
}

// undefined if the account has no password: then it isn't asked for.
const optionalField = (data: FormData, name: string) => (data.has(name) ? field(data, name) : undefined);

export async function changePasswordAction(_previous: FormState, data: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/settings");
  const parsed = passwordSchema.safeParse({
    current: optionalField(data, "current"),
    password: field(data, "password"),
  });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  const limit = await rateLimit(`password:${user.id}`, 10, 60);
  if (!limit.allowed) return { message: await limitMessage(limit) };

  const { current = "", password } = parsed.data;
  const storedHash = await getPasswordHash(user.id);
  if (storedHash && !(await verifyPassword(storedHash, current))) return { fieldErrors: { current: "passwordWrong" } };
  await setPassword(user.id, await hashPassword(password));
  await createSession(user.id);
  redirect("/settings?done=password");
}

export async function deleteAccountAction(_previous: FormState, data: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/settings");
  const values = { confirmation: field(data, "confirmation") };
  const parsed = deleteAccountSchema.safeParse({
    ...values,
    "confirmation-password": optionalField(data, "confirmation-password"),
  });
  if (!parsed.success) return { values, fieldErrors: toFieldErrors(parsed.error) };
  const limit = await rateLimit(`password:${user.id}`, 10, 60);
  if (!limit.allowed) return { values, message: await limitMessage(limit) };

  const { confirmation, "confirmation-password": password = "" } = parsed.data;
  if (confirmation.toLowerCase() !== user.username.toLowerCase()) {
    return { values, fieldErrors: { confirmation: "usernameMismatch" } };
  }
  const storedHash = await getPasswordHash(user.id);
  if (storedHash && !(await verifyPassword(storedHash, password))) {
    return { values, fieldErrors: { "confirmation-password": "passwordWrong" } };
  }
  if (!(await deleteAccount(user.id))) return { values, message: (await getDictionary()).errors.lastAdmin };
  await destroySession();
  redirect("/login?done=deleted");
}
