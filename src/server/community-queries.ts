import "server-only";
import { and, avg, count, desc, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { gameFavorites, gameFeedback, gameFeedbackVotes, gameReviews, games, gameUpvotes, users } from "@/db/schema";
import type { feedbackCategory } from "@/db/schema";
import { buildThreads, COMMUNITY_PAGE_SIZE, paginate, type ThreadEntryData, type ThreadNode } from "./threads";

type Category = (typeof feedbackCategory.enumValues)[number];

export async function getViewerMarks(gameId: string, userId: string | undefined) {
  if (!userId) return { upvoted: false, saved: false };
  const db = getDb();
  const [[vote], [favorite]] = await Promise.all([
    db
      .select({ gameId: gameUpvotes.gameId })
      .from(gameUpvotes)
      .where(and(eq(gameUpvotes.gameId, gameId), eq(gameUpvotes.userId, userId))),
    db
      .select({ gameId: gameFavorites.gameId })
      .from(gameFavorites)
      .where(and(eq(gameFavorites.gameId, gameId), eq(gameFavorites.userId, userId))),
  ]);
  return { upvoted: Boolean(vote), saved: Boolean(favorite) };
}

// --- Ratings ---------------------------------------------------------------

const reviewColumns = {
  id: gameReviews.id,
  userId: gameReviews.userId,
  author: users.username,
  authorX: users.xHandle,
  scoreOverall: gameReviews.scoreOverall,
  scoreGameplay: gameReviews.scoreGameplay,
  scoreOriginality: gameReviews.scoreOriginality,
  scoreArtAudio: gameReviews.scoreArtAudio,
  scoreDocs: gameReviews.scoreDocs,
  bodyMd: gameReviews.bodyMd,
  isHidden: gameReviews.isHidden,
  createdAt: gameReviews.createdAt,
  updatedAt: gameReviews.updatedAt,
};

const selectReviews = () =>
  getDb().select(reviewColumns).from(gameReviews).innerJoin(users, eq(users.id, gameReviews.userId)).$dynamic();

export type Review = Awaited<ReturnType<typeof selectReviews>>[number];

export async function getReviews(gameId: string, requestedPage: number, viewerId: string | undefined) {
  const visible = and(eq(gameReviews.gameId, gameId), eq(gameReviews.isHidden, false));
  const average = (column: Parameters<typeof avg>[0]) => avg(column).mapWith(Number);
  const [summary] = await getDb()
    .select({
      total: count(),
      scoreGameplay: average(gameReviews.scoreGameplay),
      scoreOriginality: average(gameReviews.scoreOriginality),
      scoreArtAudio: average(gameReviews.scoreArtAudio),
      scoreDocs: average(gameReviews.scoreDocs),
    })
    .from(gameReviews)
    .where(visible);

  const { page, pages, offset } = paginate(summary?.total ?? 0, requestedPage);
  const [reviews, [mine]] = await Promise.all([
    selectReviews()
      .where(visible)
      .orderBy(desc(gameReviews.updatedAt), gameReviews.id)
      .limit(COMMUNITY_PAGE_SIZE)
      .offset(offset),
    viewerId ? selectReviews().where(and(eq(gameReviews.gameId, gameId), eq(gameReviews.userId, viewerId))) : [],
  ]);
  return { averages: summary, reviews, mine: mine ?? null, page, pages };
}

// Latest reviews of a game, for its overview.
export const getLatestReviews = (gameId: string, limit = 3) =>
  selectReviews()
    .where(and(eq(gameReviews.gameId, gameId), eq(gameReviews.isHidden, false)))
    .orderBy(desc(gameReviews.updatedAt), gameReviews.id)
    .limit(limit);

// Latest reviews of any published game, for the home page. Scores without text don't say
// much there.
export const getHomeReviews = (limit = 3) =>
  getDb()
    .select({
      id: gameReviews.id,
      author: users.username,
      score: gameReviews.scoreOverall,
      body: sql<string>`${gameReviews.bodyMd}`,
      at: gameReviews.updatedAt,
      slug: games.slug,
      title: games.title,
    })
    .from(gameReviews)
    .innerJoin(games, eq(games.id, gameReviews.gameId))
    .innerJoin(users, eq(users.id, gameReviews.userId))
    .where(and(eq(games.moderationStatus, "PUBLISHED"), eq(gameReviews.isHidden, false), isNotNull(gameReviews.bodyMd)))
    .orderBy(desc(gameReviews.updatedAt), gameReviews.id)
    .limit(limit);

export type HomeReview = Awaited<ReturnType<typeof getHomeReviews>>[number];

// --- Feedback --------------------------------------------------------------

type FeedbackRow = ThreadEntryData & {
  category: Category;
  status: (typeof gameFeedback.$inferSelect)["status"];
  helpfulCount: number;
  votedHelpful: boolean;
};
export type FeedbackNode = ThreadNode<FeedbackRow>;

const isVisible = and(isNull(gameFeedback.deletedAt), eq(gameFeedback.isHidden, false));

export async function countFeedback(gameId: string): Promise<number> {
  const [row] = await getDb()
    .select({ total: count() })
    .from(gameFeedback)
    .where(and(eq(gameFeedback.gameId, gameId), isVisible));
  return row?.total ?? 0;
}

export async function getFeedback(
  gameId: string,
  { category, page: requestedPage }: { category?: Category; page: number },
  viewerId: string | undefined,
) {
  const db = getDb();
  const roots = and(
    eq(gameFeedback.gameId, gameId),
    isNull(gameFeedback.parentId),
    category && eq(gameFeedback.category, category),
    sql`(${isVisible} or exists (
      select 1 from game_feedback reply
      where reply.parent_id = ${gameFeedback.id} and reply.deleted_at is null and not reply.is_hidden
    ))`,
  );
  const [summary] = await db.select({ total: count() }).from(gameFeedback).where(roots);
  const { page, pages, offset } = paginate(summary?.total ?? 0, requestedPage);

  const rootRows = await db
    .select({ id: gameFeedback.id })
    .from(gameFeedback)
    .where(roots)
    .orderBy(desc(gameFeedback.createdAt), gameFeedback.id)
    .limit(COMMUNITY_PAGE_SIZE)
    .offset(offset);
  const rootIds = rootRows.map(({ id }) => id);
  if (rootIds.length === 0) return { threads: [], total: 0, page, pages };

  // The roots on this page and all their replies, at any depth.
  const threadIds = await db.execute<{ id: string }>(sql`
    with recursive thread as (
      select id from game_feedback where ${inArray(sql`id`, rootIds)}
      union all
      select reply.id from game_feedback reply join thread on reply.parent_id = thread.id
    ) select id from thread`);

  const rows: FeedbackRow[] = await db
    .select({
      id: gameFeedback.id,
      parentId: gameFeedback.parentId,
      authorId: gameFeedback.authorId,
      author: sql<string>`coalesce(${users.username}, '')`,
      authorX: users.xHandle,
      category: gameFeedback.category,
      status: gameFeedback.status,
      bodyMd: sql<string | null>`case when ${isVisible} then ${gameFeedback.bodyMd} end`,
      helpfulCount: gameFeedback.helpfulCount,
      votedHelpful: viewerId
        ? sql<boolean>`exists (select 1 from ${gameFeedbackVotes} where ${gameFeedbackVotes.feedbackId} = ${gameFeedback.id} and ${gameFeedbackVotes.userId} = ${viewerId})`
        : sql<boolean>`false`,
      createdAt: gameFeedback.createdAt,
      isEdited: sql<boolean>`${gameFeedback.updatedAt} > ${gameFeedback.createdAt} + interval '1 minute'`,
    })
    .from(gameFeedback)
    .leftJoin(users, eq(users.id, gameFeedback.authorId))
    .where(
      inArray(
        gameFeedback.id,
        threadIds.map(({ id }) => id),
      ),
    )
    .orderBy(gameFeedback.createdAt);

  return { threads: buildThreads(rows, rootIds), total: summary?.total ?? 0, page, pages };
}
