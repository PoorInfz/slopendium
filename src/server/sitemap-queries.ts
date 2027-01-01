import "server-only";
import { desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { aiProposals, games, users } from "@/db/schema";

// A sitemap allows 50,000 addresses: they're split among the three types.
const MAX_ENTRIES = 16_000;

export async function getSitemapEntries() {
  const db = getDb();
  const [gameRows, proposalRows, authors] = await Promise.all([
    db
      .select({ slug: games.slug, updatedAt: games.updatedAt })
      .from(games)
      .where(eq(games.moderationStatus, "PUBLISHED"))
      .orderBy(desc(games.updatedAt))
      .limit(MAX_ENTRIES),
    db
      .select({ slug: aiProposals.slug, updatedAt: aiProposals.updatedAt })
      .from(aiProposals)
      .where(eq(aiProposals.moderationStatus, "PUBLISHED"))
      .orderBy(desc(aiProposals.updatedAt))
      .limit(MAX_ENTRIES),
    // Only profiles with something published: empty ones add nothing for a search engine.
    db
      .select({ username: users.username })
      .from(users)
      .where(
        sql`exists (select 1 from ${games} where ${games.authorId} = ${users.id} and ${games.moderationStatus} = 'PUBLISHED')
          or exists (select 1 from ${aiProposals} where ${aiProposals.authorId} = ${users.id} and ${aiProposals.moderationStatus} = 'PUBLISHED')`,
      )
      .orderBy(users.username)
      .limit(MAX_ENTRIES),
  ]);
  return { games: gameRows, proposals: proposalRows, authors };
}
