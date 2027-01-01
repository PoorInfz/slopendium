import "server-only";
import { lt, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb } from "@/db";
import { rateLimits } from "@/db/schema";
import { getEnv } from "@/lib/env";

export type RateLimitResult = { allowed: true } | { allowed: false; retryAfterMinutes: number };

// A fixed window stored in PostgreSQL: it works with several instances and doesn't need
// Redis. The upsert is atomic, so simultaneous requests can't slip through.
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

// The last value of the header is used, which is the one added by the reverse proxy: the
// client can make up the earlier ones.
export async function clientIp(): Promise<string> {
  const forwarded = (await headers()).get(getEnv().CLIENT_IP_HEADER);
  return forwarded?.split(",").at(-1)?.trim() || "unknown";
}
