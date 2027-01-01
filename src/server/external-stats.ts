import "server-only";
import { and, type Column, eq, isNull, like, or, sql } from "drizzle-orm";
import type { z } from "zod";
import { getDb } from "@/db";
import { games, repoStats } from "@/db/schema";
import type { RepoStats } from "@/lib/repo-stats";
import type { RobloxStats } from "@/lib/roblox";
import type { SteamStats } from "@/lib/steam";

const TTL_MINUTES = 20;
const WATCH_EVERY_MINUTES = 10;

export async function readJson<T>(url: string, schema: z.ZodType<T>, headers: Record<string, string> = {}): Promise<T> {
  const response = await fetch(url, {
    headers: { "User-Agent": "slopendium", ...headers },
    cache: "no-store",
    signal: AbortSignal.timeout(4_000),
  });
  if (!response.ok) throw new Error(`${new URL(url).host} responded with ${response.status}`);
  return schema.parse(await response.json());
}

// Returns what's stored while it's recent. If the service fails, the last good data is
// still shown and, if there never was any, null. Each address always uses the same reader,
// so what's stored for it always has the same shape.
export async function readThrough<Stats extends RepoStats | RobloxStats | SteamStats>(
  url: string,
  read: () => Promise<Stats>,
): Promise<Stats | null> {
  const db = getDb();
  // Only the request that manages to update the date queries the API: the rest use what's
  // stored, even if they all arrive at once.
  const [claimed] = await db
    .insert(repoStats)
    .values({ repoUrl: url, checkedAt: new Date() })
    .onConflictDoUpdate({
      target: repoStats.repoUrl,
      set: { checkedAt: new Date() },
      setWhere: sql`${repoStats.checkedAt} < now() - make_interval(mins => ${TTL_MINUTES})`,
    })
    .returning({ data: repoStats.data });

  if (!claimed) {
    const [saved] = await db.select({ data: repoStats.data }).from(repoStats).where(eq(repoStats.repoUrl, url));
    return (saved?.data ?? null) as Stats | null;
  }
  try {
    const data = await read();
    const lastActivityAt = data.lastActivityAt ? new Date(data.lastActivityAt) : null;
    await db.update(repoStats).set({ data, lastActivityAt }).where(eq(repoStats.repoUrl, url));
    return data;
  } catch (error) {
    console.warn(`Could not read the data of ${url}:`, error instanceof Error ? error.message : error);
    return claimed.data as Stats | null;
  }
}

const BATCH = 20;

// Addresses of published games, among those that start with the prefix, that have gone
// longest without a look.
export async function dueGames(column: Column, prefix: string): Promise<string[]> {
  const due = await getDb()
    .selectDistinct({ url: sql<string>`${column}`, checkedAt: repoStats.checkedAt })
    .from(games)
    .leftJoin(repoStats, eq(repoStats.repoUrl, column))
    .where(
      and(
        eq(games.moderationStatus, "PUBLISHED"),
        like(column, `${prefix}%`),
        or(isNull(repoStats.checkedAt), sql`${repoStats.checkedAt} < now() - interval '1 hour'`),
      ),
    )
    .orderBy(sql`${repoStats.checkedAt} asc nulls first`)
    .limit(BATCH);
  return due.map(({ url }) => url);
}

// Repeats a check in the background, so that games show up as updated even if nobody visits
// their page.
export function watch(name: string, check: () => Promise<void>): void {
  const run = () => check().catch((error: unknown) => console.warn(`Could not check ${name}:`, error));
  setTimeout(run, 15_000).unref();
  setInterval(run, WATCH_EVERY_MINUTES * 60_000).unref();
}
