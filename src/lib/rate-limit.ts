import "server-only";
import { lt, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb } from "@/db";
import { rateLimits } from "@/db/schema";
import { getEnv } from "@/lib/env";

export type RateLimitResult = { allowed: true } | { allowed: false; retryAfterMinutes: number };

// Ventana fija guardada en PostgreSQL: funciona con varias instancias y no
// necesita Redis. El upsert es atómico, así que no se cuela con peticiones
// simultáneas.
export async function rateLimit(key: string, limit: number, windowMinutes: number): Promise<RateLimitResult> {
  const db = getDb();
  const resetAt = sql`now() + make_interval(mins => ${windowMinutes})`;
  const expired = sql`${rateLimits.resetAt} <= now()`;

  await db.delete(rateLimits).where(lt(rateLimits.resetAt, sql`now() - interval '1 day'`));
  const [row] = await db
    .insert(rateLimits)
    .values({ key, hits: 1, resetAt })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        hits: sql`case when ${expired} then 1 else ${rateLimits.hits} + 1 end`,
        resetAt: sql`case when ${expired} then ${resetAt} else ${rateLimits.resetAt} end`,
      },
    })
    .returning({ hits: rateLimits.hits, resetAt: rateLimits.resetAt });

  if (!row || row.hits <= limit) return { allowed: true };
  return {
    allowed: false,
    retryAfterMinutes: Math.max(1, Math.ceil((row.resetAt.getTime() - Date.now()) / 60_000)),
  };
}

// Se usa el último valor de la cabecera, que es el que añade el proxy inverso:
// los anteriores los puede inventar el cliente.
export async function clientIp(): Promise<string> {
  const forwarded = (await headers()).get(getEnv().CLIENT_IP_HEADER);
  return forwarded?.split(",").at(-1)?.trim() || "unknown";
}
