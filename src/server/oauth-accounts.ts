import "server-only";
import { randomInt } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { accounts, users } from "@/db/schema";
import type { OAuthProfile } from "@/lib/auth/oauth";
import type { OAuthProvider } from "@/lib/catalog";
import { uniqueViolation } from "@/lib/db-errors";
import type { ErrorKey } from "@/lib/i18n";
import { emailSchema, RESERVED_USERNAMES } from "@/lib/validation/auth";

type Result = { ok: true; userId: string } | { ok: false; error: ErrorKey };

async function findLinkedUser(provider: OAuthProvider, providerAccountId: string) {
  const [account] = await getDb()
    .select({ userId: accounts.userId })
    .from(accounts)
    .where(and(eq(accounts.provider, provider), eq(accounts.providerAccountId, providerAccountId)));
  return account?.userId ?? null;
}

export async function linkAccount(userId: string, provider: OAuthProvider, profile: OAuthProfile): Promise<Result> {
  const linkedTo = await findLinkedUser(provider, profile.id);
  if (linkedTo) return linkedTo === userId ? { ok: true, userId } : { ok: false, error: "oauthAlreadyLinked" };
  try {
    await getDb().insert(accounts).values({ provider, providerAccountId: profile.id, userId });
    return { ok: true, userId };
  } catch (error) {
    if (uniqueViolation(error) === "accounts_user_provider_key") return { ok: false, error: "oauthProviderTaken" };
    throw error;
  }
}

function usernameCandidates(login: string): string[] {
  const base = login
    .replace(/[^a-z0-9_-]/gi, "-")
    .replace(/^[-_]+/, "")
    .slice(0, 24);
  const usable = base.length >= 3 && !RESERVED_USERNAMES.has(base.toLowerCase());
  const stem = usable ? base : "jugador";
  const suffixed = Array.from({ length: 5 }, () => `${stem.slice(0, 18)}-${randomInt(1000, 99999)}`);
  return usable ? [stem, ...suffixed] : suffixed;
}

export async function signInWithProfile(provider: OAuthProvider, profile: OAuthProfile): Promise<Result> {
  const linkedTo = await findLinkedUser(provider, profile.id);
  if (linkedTo) return { ok: true, userId: linkedTo };

  const email = emailSchema.safeParse(profile.email ?? "");
  if (!email.success) return { ok: false, error: "oauthNoEmail" };

  // No se conecta sola con una cuenta que tenga el mismo correo: aquí no se
  // verifica el correo al registrarse, así que esa cuenta podría ser de otra
  // persona. La conexión se hace desde /settings, con la sesión iniciada.
  const [existing] = await getDb()
    .select({ id: users.id })
    .from(users)
    .where(sql`lower(${users.email}) = ${email.data}`);
  if (existing) return { ok: false, error: "oauthEmailInUse" };

  for (const username of usernameCandidates(profile.login)) {
    try {
      const userId = await getDb().transaction(async (tx) => {
        const [created] = await tx
          .insert(users)
          .values({ username, email: email.data, avatarUrl: profile.avatarUrl })
          .returning({ id: users.id });
        if (!created) throw new Error("El alta no devolvió ningún usuario");
        await tx.insert(accounts).values({ provider, providerAccountId: profile.id, userId: created.id });
        return created.id;
      });
      return { ok: true, userId };
    } catch (error) {
      const constraint = uniqueViolation(error);
      if (constraint === "users_username_key") continue;
      if (constraint === "users_email_key") return { ok: false, error: "oauthEmailInUse" };
      throw error;
    }
  }
  return { ok: false, error: "oauthFailed" };
}
