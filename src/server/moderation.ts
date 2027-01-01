import "server-only";
import { and, count, desc, eq, ilike, inArray, isNotNull, max, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { aiProposalComments, aiProposals, gameFeedback, gameReviews, games, reports, users } from "@/db/schema";
import type { ReportReason, ReportTarget } from "@/lib/catalog";
import { gameUrl } from "@/lib/validation/community";
import { proposalUrl } from "@/lib/validation/proposal";
import type { Target } from "@/lib/validation/report";
import { lockGame, recalculateRating } from "./ratings";
import { paginate } from "./threads";

const PAGE_SIZE = 20;

// --- Content that can be moderated -----------------------------------------

export type ModeratedItem = Target & {
  authorId: string;
  author: string;
  // Title of the game or idea it belongs to.
  title: string;
  body: string;
  url: string;
  isHidden: boolean;
};

const hiddenStatus = (column: typeof games.moderationStatus | typeof aiProposals.moderationStatus) =>
  sql<boolean>`${column} = 'HIDDEN'`;

// Each type of content lives in its own table; here they're all read in the same shape.
export async function findItem({ type, id }: Target): Promise<ModeratedItem | null> {
  const db = getDb();
  const authorOf = { authorId: users.id, author: users.username };
  switch (type) {
    case "GAME": {
      const [row] = await db
        .select({
          ...authorOf,
          title: games.title,
          body: games.summary,
          slug: games.slug,
          isHidden: hiddenStatus(games.moderationStatus),
        })
        .from(games)
        .innerJoin(users, eq(users.id, games.authorId))
        .where(eq(games.id, id));
      return row ? { type, id, ...row, url: gameUrl(row.slug) } : null;
    }
    case "PROPOSAL": {
      const [row] = await db
        .select({
          ...authorOf,
          title: aiProposals.title,
          body: aiProposals.pitch,
          slug: aiProposals.slug,
          isHidden: hiddenStatus(aiProposals.moderationStatus),
        })
        .from(aiProposals)
        .innerJoin(users, eq(users.id, aiProposals.authorId))
        .where(eq(aiProposals.id, id));
      return row ? { type, id, ...row, url: proposalUrl(row.slug) } : null;
    }
    case "REVIEW": {
      const [row] = await db
        .select({
          ...authorOf,
          title: games.title,
          body: sql<string>`coalesce(${gameReviews.bodyMd}, '')`,
          slug: games.slug,
          isHidden: gameReviews.isHidden,
        })
        .from(gameReviews)
        .innerJoin(users, eq(users.id, gameReviews.userId))
        .innerJoin(games, eq(games.id, gameReviews.gameId))
        .where(eq(gameReviews.id, id));
      return row ? { type, id, ...row, url: gameUrl(row.slug, { tab: "reviews" }) } : null;
    }
    case "FEEDBACK": {
      const [row] = await db
        .select({
          ...authorOf,
          title: games.title,
          body: gameFeedback.bodyMd,
          slug: games.slug,
          isHidden: gameFeedback.isHidden,
        })
        .from(gameFeedback)
        .innerJoin(users, eq(users.id, gameFeedback.authorId))
        .innerJoin(games, eq(games.id, gameFeedback.gameId))
        .where(and(eq(gameFeedback.id, id), sql`${gameFeedback.deletedAt} is null`));
      return row ? { type, id, ...row, url: gameUrl(row.slug, { tab: "feedback" }) } : null;
    }
    case "COMMENT": {
      const [row] = await db
        .select({
          ...authorOf,
          title: aiProposals.title,
          body: aiProposalComments.bodyMd,
          slug: aiProposals.slug,
          isHidden: aiProposalComments.isHidden,
        })
        .from(aiProposalComments)
        .innerJoin(users, eq(users.id, aiProposalComments.authorId))
        .innerJoin(aiProposals, eq(aiProposals.id, aiProposalComments.proposalId))
        .where(and(eq(aiProposalComments.id, id), sql`${aiProposalComments.deletedAt} is null`));
      return row ? { type, id, ...row, url: proposalUrl(row.slug, { tab: "comments" }) } : null;
    }
  }
}

// Hides or shows again. Hidden content isn't deleted: its author (for games and ideas) and
// the administrators still see it, and it can be undone.
export async function setHidden({ type, id }: Target, isHidden: boolean): Promise<void> {
  const moderationStatus = isHidden ? "HIDDEN" : "PUBLISHED";
  await getDb().transaction(async (tx) => {
    switch (type) {
      case "GAME":
        await tx
          .update(games)
          // After showing it again, it has to be featured again on purpose.
          .set({ moderationStatus, ...(isHidden && { isFeatured: false }) })
          .where(eq(games.id, id));
        return;
      case "PROPOSAL":
        await tx.update(aiProposals).set({ moderationStatus }).where(eq(aiProposals.id, id));
        return;
      case "FEEDBACK":
        await tx.update(gameFeedback).set({ isHidden }).where(eq(gameFeedback.id, id));
        return;
      case "COMMENT":
        await tx.update(aiProposalComments).set({ isHidden }).where(eq(aiProposalComments.id, id));
        return;
      case "REVIEW": {
        const [review] = await tx
          .select({ gameId: gameReviews.gameId })
          .from(gameReviews)
          .where(eq(gameReviews.id, id));
        if (!review) return;
        await lockGame(tx, review.gameId);
        await tx.update(gameReviews).set({ isHidden }).where(eq(gameReviews.id, id));
        // The average score stops counting what isn't visible.
        await recalculateRating(tx, review.gameId);
      }
    }
  });
}

export async function setFeatured(gameId: string, isFeatured: boolean): Promise<boolean> {
  const updated = await getDb()
    .update(games)
    .set({ isFeatured })
    .where(and(eq(games.id, gameId), eq(games.moderationStatus, "PUBLISHED")))
    .returning({ id: games.id });
  return updated.length > 0;
}

// --- Reports ---------------------------------------------------------------

type NewReport = { reason: ReportReason; details: string | null };
export type ReportOutcome = "created" | "gone" | "own";

export async function createReport(reporterId: string, target: Target, report: NewReport): Promise<ReportOutcome> {
  const item = await findItem(target);
  if (!item || item.isHidden) return "gone";
  if (item.authorId === reporterId) return "own";
  await getDb()
    .insert(reports)
    .values({ ...report, reporterId, targetType: target.type, targetId: target.id })
    // Reporting the same thing twice doesn't add up: the first report is still open.
    .onConflictDoNothing();
  return "created";
}

// Closes every open report about the same content at once.
export async function closeReports(adminId: string, target: Target, status: "RESOLVED" | "DISMISSED"): Promise<void> {
  await getDb()
    .update(reports)
    .set({ status, resolvedById: adminId, resolvedAt: new Date() })
    .where(and(eq(reports.targetType, target.type), eq(reports.targetId, target.id), eq(reports.status, "OPEN")));
}

export async function getOpenReports(requestedPage: number) {
  const db = getDb();
  const open = eq(reports.status, "OPEN");
  const [summary] = await db
    .select({ total: sql<number>`count(distinct (${reports.targetType}, ${reports.targetId}))`.mapWith(Number) })
    .from(reports)
    .where(open);
  const { page, pages, offset } = paginate(summary?.total ?? 0, requestedPage, PAGE_SIZE);

  // What most people have flagged goes first.
  const targets = await db
    .select({ type: reports.targetType, id: reports.targetId, total: count() })
    .from(reports)
    .where(open)
    .groupBy(reports.targetType, reports.targetId)
    .orderBy(desc(count()), max(reports.createdAt), reports.targetId)
    .limit(PAGE_SIZE)
    .offset(offset);
  if (targets.length === 0) return { groups: [], page, pages };

  const [details, items] = await Promise.all([
    db
      .select({
        id: reports.id,
        targetId: reports.targetId,
        targetType: reports.targetType,
        reason: reports.reason,
        details: reports.details,
        createdAt: reports.createdAt,
        reporter: users.username,
      })
      .from(reports)
      .innerJoin(users, eq(users.id, reports.reporterId))
      .where(
        and(
          open,
          inArray(
            reports.targetId,
            targets.map(({ id }) => id),
          ),
        ),
      )
      .orderBy(reports.createdAt),
    Promise.all(targets.map(findItem)),
  ]);
  const groups = targets.map((target, index) => ({
    target: { type: target.type, id: target.id },
    // null if its author has already deleted it.
    item: items[index] ?? null,
    reports: details.filter((report) => report.targetId === target.id && report.targetType === target.type),
  }));
  return { groups, page, pages };
}

// --- Panel lists -----------------------------------------------------------

const gameColumns = {
  id: games.id,
  slug: games.slug,
  title: games.title,
  summary: games.summary,
  thumbnailUrl: games.thumbnailUrl,
  repoUrl: games.repoUrl,
  demoUrl: games.demoUrl,
  licenseCode: games.licenseCode,
  moderationStatus: games.moderationStatus,
  isFeatured: games.isFeatured,
  createdAt: games.createdAt,
  author: users.username,
};

const selectGames = () =>
  getDb().select(gameColumns).from(games).innerJoin(users, eq(users.id, games.authorId)).$dynamic();

export type AdminGame = Awaited<ReturnType<typeof selectGames>>[number];

// % and _ are LIKE wildcards: typed in the search box, they're searched for literally.
const containing = (text: string) => `%${text.replace(/[\\%_]/g, "\\$&")}%`;

export async function getAdminGames(options: { pending: boolean; q?: string; page: number }) {
  const pattern = options.q && containing(options.q);
  const where = and(
    options.pending ? eq(games.moderationStatus, "PENDING") : undefined,
    pattern ? or(ilike(games.title, pattern), ilike(users.username, pattern)) : undefined,
  );
  const [summary] = await getDb()
    .select({ total: count() })
    .from(games)
    .innerJoin(users, eq(users.id, games.authorId))
    .where(where);
  const { page, pages, offset } = paginate(summary?.total ?? 0, options.page, PAGE_SIZE);
  const results = await selectGames()
    .where(where)
    // The queue is handled in order of arrival.
    .orderBy(...(options.pending ? [games.createdAt] : [desc(games.isFeatured), desc(games.createdAt)]), games.id)
    .limit(PAGE_SIZE)
    .offset(offset);
  return { games: results, page, pages };
}

export async function getAdminUsers(options: { q?: string; page: number }) {
  const pattern = options.q && containing(options.q);
  const where = pattern ? or(ilike(users.username, pattern), ilike(users.email, pattern)) : undefined;
  const [summary] = await getDb().select({ total: count() }).from(users).where(where);
  const { page, pages, offset } = paginate(summary?.total ?? 0, options.page, PAGE_SIZE);
  const results = await getDb()
    .select({
      id: users.id,
      username: users.username,
      email: users.email,
      role: users.role,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(where)
    .orderBy(desc(users.createdAt), users.id)
    .limit(PAGE_SIZE)
    .offset(offset);
  return { users: results, page, pages };
}

export async function getRole(userId: string) {
  const [user] = await getDb().select({ role: users.role }).from(users).where(eq(users.id, userId));
  return user?.role ?? null;
}

// Who to ask for help if you can't sign in: administrators who have added their X account.
export const getAdminContacts = () =>
  getDb()
    .select({ username: users.username, xHandle: sql<string>`${users.xHandle}` })
    .from(users)
    .where(and(eq(users.role, "ADMIN"), isNotNull(users.xHandle)))
    .orderBy(users.createdAt)
    .limit(3);

const HIDDEN = sql`(
  select 'GAME' as type, id, updated_at as at from games where moderation_status = 'HIDDEN'
  union all select 'PROPOSAL', id, updated_at from ai_proposals where moderation_status = 'HIDDEN'
  union all select 'REVIEW', id, updated_at from game_reviews where is_hidden
  union all select 'FEEDBACK', id, updated_at from game_feedback where is_hidden and deleted_at is null
  union all select 'COMMENT', id, updated_at from ai_proposal_comments where is_hidden and deleted_at is null
) hidden`;

export async function getHiddenItems(requestedPage: number) {
  const db = getDb();
  const [summary] = await db.execute<{ total: number }>(sql`select count(*)::int as total from ${HIDDEN}`);
  const { page, pages, offset } = paginate(summary?.total ?? 0, requestedPage, PAGE_SIZE);
  const rows = await db.execute<{ type: ReportTarget; id: string }>(
    sql`select type, id from ${HIDDEN} order by at desc, id limit ${PAGE_SIZE} offset ${offset}`,
  );
  const items = await Promise.all(rows.map(({ type, id }) => findItem({ type, id })));
  return { items: items.filter((item) => item !== null), page, pages };
}

export async function getAdminTotals() {
  const db = getDb();
  const [[open], [pending], [hidden]] = await Promise.all([
    db
      .select({ total: sql<number>`count(distinct (${reports.targetType}, ${reports.targetId}))`.mapWith(Number) })
      .from(reports)
      .where(eq(reports.status, "OPEN")),
    db.select({ total: count() }).from(games).where(eq(games.moderationStatus, "PENDING")),
    db.execute<{ total: number }>(sql`select count(*)::int as total from ${HIDDEN}`),
  ]);
  return { reports: open?.total ?? 0, pending: pending?.total ?? 0, games: 0, hidden: hidden?.total ?? 0, users: 0 };
}
