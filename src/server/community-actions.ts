"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { gameFavorites, gameFeedback, gameFeedbackVotes, gameReviews, games, gameUpvotes } from "@/db/schema";
import type { CurrentUser } from "@/lib/auth/session";
import { FEEDBACK_STATUSES } from "@/lib/catalog";
import { messageSchema, newFeedbackSchema, type ReviewInput, reviewSchema } from "@/lib/validation/community";
import { type ActionResult, failure, invalid, type Limit, withUser } from "./action-kit";
import { canEditGame, canViewGame, type Game, getGame } from "./game-queries";
import { lockGame, recalculateRating } from "./ratings";

// Shared checks: session, action limit and visible game.
async function onGame(
  slug: string,
  limit: Limit,
  action: (game: Game, user: CurrentUser) => Promise<ActionResult | void>,
): Promise<ActionResult> {
  return withUser(limit, async (user) => {
    const game = await getGame(z.string().parse(slug));
    if (!game || !canViewGame(game, user)) return failure("forbidden");
    const result = await action(game, user);
    revalidatePath(`/games/${game.slug}`);
    return result;
  });
}

export async function toggleUpvoteAction(slug: string): Promise<ActionResult> {
  return onGame(slug, { name: "vote", perHour: 200 }, (game, user) =>
    getDb().transaction(async (tx) => {
      await lockGame(tx, game.id);
      const mine = and(eq(gameUpvotes.gameId, game.id), eq(gameUpvotes.userId, user.id));
      const removed = await tx.delete(gameUpvotes).where(mine).returning({ gameId: gameUpvotes.gameId });
      if (removed.length === 0) await tx.insert(gameUpvotes).values({ gameId: game.id, userId: user.id });
      await tx
        .update(games)
        .set({ upvotesCount: sql`(select count(*) from ${gameUpvotes} where ${gameUpvotes.gameId} = ${game.id})` })
        .where(eq(games.id, game.id));
    }),
  );
}

export async function toggleFavoriteAction(slug: string): Promise<ActionResult> {
  return onGame(slug, { name: "vote", perHour: 200 }, async (game, user) => {
    const db = getDb();
    const mine = and(eq(gameFavorites.gameId, game.id), eq(gameFavorites.userId, user.id));
    const removed = await db.delete(gameFavorites).where(mine).returning({ gameId: gameFavorites.gameId });
    if (removed.length === 0) {
      await db.insert(gameFavorites).values({ gameId: game.id, userId: user.id }).onConflictDoNothing();
    }
  });
}

// --- Ratings ---------------------------------------------------------------

export async function saveReviewAction(slug: string, input: ReviewInput): Promise<ActionResult> {
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  return onGame(slug, { name: "review", perHour: 30 }, async (game, user) => {
    if (game.authorId === user.id) return failure("ownReview");
    await getDb().transaction(async (tx) => {
      await lockGame(tx, game.id);
      await tx
        .insert(gameReviews)
        .values({ ...parsed.data, gameId: game.id, userId: user.id })
        .onConflictDoUpdate({
          target: [gameReviews.gameId, gameReviews.userId],
          set: { ...parsed.data, updatedAt: new Date() },
        });
      await recalculateRating(tx, game.id);
    });
  });
}

export async function deleteReviewAction(slug: string): Promise<ActionResult> {
  return onGame(slug, { name: "review", perHour: 30 }, async (game, user) => {
    const removed = await getDb().transaction(async (tx) => {
      await lockGame(tx, game.id);
      // A rating taken down can't be deleted: writing it again would be enough to get around
      // moderation.
      const rows = await tx
        .delete(gameReviews)
        .where(and(eq(gameReviews.gameId, game.id), eq(gameReviews.userId, user.id), eq(gameReviews.isHidden, false)))
        .returning({ id: gameReviews.id });
      await recalculateRating(tx, game.id);
      return rows.length;
    });
    if (removed === 0) return failure("forbidden");
  });
}

// --- Feedback --------------------------------------------------------------

async function findFeedback(gameId: string, id: string) {
  const [entry] = await getDb()
    .select()
    .from(gameFeedback)
    .where(and(eq(gameFeedback.id, z.uuid().parse(id)), eq(gameFeedback.gameId, gameId)));
  return entry && !entry.deletedAt && !entry.isHidden ? entry : null;
}

export async function postFeedbackAction(slug: string, category: string, body: string): Promise<ActionResult> {
  const parsed = newFeedbackSchema.safeParse({ category, bodyMd: body });
  if (!parsed.success) return invalid(parsed.error);
  return onGame(slug, { name: "feedback", perHour: 30 }, async (game, user) => {
    await getDb()
      .insert(gameFeedback)
      .values({ ...parsed.data, gameId: game.id, authorId: user.id });
  });
}

export async function replyFeedbackAction(slug: string, parentId: string, body: string): Promise<ActionResult> {
  const parsed = messageSchema.safeParse(body);
  if (!parsed.success) return invalid(parsed.error);
  return onGame(slug, { name: "feedback", perHour: 30 }, async (game, user) => {
    const parent = await findFeedback(game.id, parentId);
    if (!parent) return failure("commentGone");
    // A reply inherits its thread's category.
    const { category } = parent;
    await getDb()
      .insert(gameFeedback)
      .values({ gameId: game.id, authorId: user.id, parentId, category, bodyMd: parsed.data });
  });
}

export async function editFeedbackAction(slug: string, id: string, body: string): Promise<ActionResult> {
  const parsed = messageSchema.safeParse(body);
  if (!parsed.success) return invalid(parsed.error);

  return onGame(slug, { name: "feedback", perHour: 30 }, async (game, user) => {
    const entry = await findFeedback(game.id, id);
    if (entry?.authorId !== user.id) return failure("forbidden");
    await getDb()
      .update(gameFeedback)
      .set({ bodyMd: parsed.data, updatedAt: new Date() })
      .where(eq(gameFeedback.id, id));
  });
}

// If it has replies, the text is cleared and the gap stays so the thread isn't broken.
// Otherwise it's deleted completely.
export async function deleteFeedbackAction(slug: string, id: string): Promise<ActionResult> {
  return onGame(slug, { name: "feedback", perHour: 60 }, async (game, user) => {
    const entry = await findFeedback(game.id, id);
    if (!entry || (entry.authorId !== user.id && user.role !== "ADMIN")) return failure("forbidden");
    await getDb().transaction(async (tx) => {
      // The lock stops a reply from arriving between the check and the deletion.
      await tx.select({ id: gameFeedback.id }).from(gameFeedback).where(eq(gameFeedback.id, id)).for("update");
      const [reply] = await tx
        .select({ id: gameFeedback.id })
        .from(gameFeedback)
        .where(eq(gameFeedback.parentId, id))
        .limit(1);
      if (reply) {
        await tx.update(gameFeedback).set({ bodyMd: "", deletedAt: new Date() }).where(eq(gameFeedback.id, id));
      } else {
        await tx.delete(gameFeedback).where(eq(gameFeedback.id, id));
      }
    });
  });
}

export async function setFeedbackStatusAction(slug: string, id: string, status: string): Promise<ActionResult> {
  const parsed = z.enum(FEEDBACK_STATUSES).safeParse(status);
  if (!parsed.success) return failure("invalid");
  return onGame(slug, { name: "feedback-status", perHour: 200 }, async (game, user) => {
    const entry = await findFeedback(game.id, id);
    if (!canEditGame(game, user) || !entry || entry.parentId) return failure("forbidden");
    await getDb().update(gameFeedback).set({ status: parsed.data }).where(eq(gameFeedback.id, id));
  });
}

export async function toggleHelpfulAction(slug: string, id: string): Promise<ActionResult> {
  return onGame(slug, { name: "vote", perHour: 200 }, async (game, user) => {
    const entry = await findFeedback(game.id, id);
    if (!entry) return failure("commentGone");
    if (entry.authorId === user.id) return failure("ownVote");
    await getDb().transaction(async (tx) => {
      await tx.select({ id: gameFeedback.id }).from(gameFeedback).where(eq(gameFeedback.id, id)).for("update");
      const mine = and(eq(gameFeedbackVotes.feedbackId, id), eq(gameFeedbackVotes.userId, user.id));
      const removed = await tx.delete(gameFeedbackVotes).where(mine).returning({ id: gameFeedbackVotes.feedbackId });
      if (removed.length === 0) await tx.insert(gameFeedbackVotes).values({ feedbackId: id, userId: user.id });
      await tx
        .update(gameFeedback)
        .set({
          helpfulCount: sql`(select count(*) from ${gameFeedbackVotes} where ${gameFeedbackVotes.feedbackId} = ${id})`,
        })
        .where(eq(gameFeedback.id, id));
    });
  });
}
