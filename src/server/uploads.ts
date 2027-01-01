import "server-only";
import { randomBytes } from "node:crypto";
import { and, eq, inArray, isNull, lt, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { uploads } from "@/db/schema";
import { fileName, fileUrl, getStorage } from "@/lib/storage";

export async function storeUpload(userId: string, data: Buffer): Promise<string> {
  await removeOrphans();
  const name = `${randomBytes(16).toString("hex")}.webp`;
  await getStorage().put(name, data);
  await getDb()
    .insert(uploads)
    .values({ url: fileUrl(name), userId });
  return fileUrl(name);
}

export async function removeUploads(urls: string[]): Promise<void> {
  if (urls.length === 0) return;
  const removed = await getDb().delete(uploads).where(inArray(uploads.url, urls)).returning({ url: uploads.url });
  await Promise.all(removed.map(({ url }) => getStorage().remove(fileName(url))));
}

// Images uploaded in forms that were never published.
async function removeOrphans(): Promise<void> {
  const stale = await getDb()
    .select({ url: uploads.url })
    .from(uploads)
    .where(and(isNull(uploads.gameId), lt(uploads.createdAt, sql`now() - interval '1 day'`)))
    .limit(20);
  await removeUploads(stale.map(({ url }) => url));
}

// A game can only use images uploaded by whoever edits it or that were already its own.
// This stops people from linking, and then deleting, someone else's.
export async function ownsUploads(urls: string[], userId: string, gameId: string | null): Promise<boolean> {
  if (urls.length === 0) return true;
  const allowed = await getDb()
    .select({ url: uploads.url })
    .from(uploads)
    .where(
      and(
        inArray(uploads.url, urls),
        or(and(eq(uploads.userId, userId), isNull(uploads.gameId)), gameId ? eq(uploads.gameId, gameId) : undefined),
      ),
    );
  return allowed.length === new Set(urls).size;
}
