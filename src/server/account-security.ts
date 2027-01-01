import "server-only";
import { and, eq, gt, inArray, lt, notExists, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getDb } from "@/db";
import {
  aiProposalComments,
  aiProposals,
  aiProposalVotes,
  gameFeedback,
  gameFeedbackVotes,
  gameReviews,
  games,
  gameUpvotes,
  passwordResets,
  sessions,
  uploads,
  users,
} from "@/db/schema";
import { hashToken, newToken, resetExpiry } from "@/lib/auth/tokens";
import { fileName, getStorage } from "@/lib/storage";
import type { Transaction } from "./action-kit";
import { lockGame, recalculateRating } from "./ratings";

// --- Password --------------------------------------------------------------

export async function getPasswordHash(userId: string): Promise<string | null> {
  const [user] = await getDb().select({ hash: users.passwordHash }).from(users).where(eq(users.id, userId));
  return user?.hash ?? null;
}

// Changing it closes every session and cancels pending links: if someone else had got into
// the account, they're locked out.
async function replacePassword(tx: Transaction, userId: string, passwordHash: string): Promise<void> {
  await tx.update(users).set({ passwordHash }).where(eq(users.id, userId));
  await tx.delete(sessions).where(eq(sessions.userId, userId));
  await tx.delete(passwordResets).where(eq(passwordResets.userId, userId));
}

export const setPassword = (userId: string, passwordHash: string): Promise<void> =>
  getDb().transaction((tx) => replacePassword(tx, userId, passwordHash));

// Each new link cancels the previous one.
export async function createPasswordReset(userId: string): Promise<string> {
  const token = newToken();
  const reset = { tokenHash: hashToken(token), expiresAt: resetExpiry() };
  await getDb().delete(passwordResets).where(lt(passwordResets.expiresAt, new Date()));
  await getDb()
    .insert(passwordResets)
    .values({ userId, ...reset })
    .onConflictDoUpdate({ target: passwordResets.userId, set: reset });
  return token;
}

const liveReset = (token: string) =>
  and(eq(passwordResets.tokenHash, hashToken(token)), gt(passwordResets.expiresAt, new Date()));

export async function isResetValid(token: string): Promise<boolean> {
  const [reset] = await getDb().select({ userId: passwordResets.userId }).from(passwordResets).where(liveReset(token));
  return reset !== undefined;
}

// Deleting the link as it's read stops it from being used twice, even if both arrive at
// once.
export async function resetPassword(token: string, passwordHash: string): Promise<string | null> {
  return getDb().transaction(async (tx) => {
    const [reset] = await tx
      .delete(passwordResets)
      .where(liveReset(token))
      .returning({ userId: passwordResets.userId });
    if (!reset) return null;
    await replacePassword(tx, reset.userId, passwordHash);
    return reset.userId;
  });
}

// --- Deleting the account --------------------------------------------------

// Their messages disappear, except those holding replies: those are left empty and without
// an author, so as not to delete what other people wrote.
async function eraseMessages(tx: Transaction, userId: string): Promise<void> {
  const reply = alias(gameFeedback, "reply");
  const comment = alias(aiProposalComments, "reply");
  const blank = { bodyMd: "", deletedAt: new Date() };
  const isFeedbackMine = eq(gameFeedback.authorId, userId);
  const isCommentMine = eq(aiProposalComments.authorId, userId);
  await tx.delete(gameFeedback).where(
    and(
      isFeedbackMine,
      notExists(
        tx
          .select({ id: reply.id })
          .from(reply)
          .where(eq(reply.parentId, sql`game_feedback.id`)),
      ),
    ),
  );
  await tx.delete(aiProposalComments).where(
    and(
      isCommentMine,
      notExists(
        tx
          .select({ id: comment.id })
          .from(comment)
          .where(eq(comment.parentId, sql`ai_proposal_comments.id`)),
      ),
    ),
  );
  await tx.update(gameFeedback).set(blank).where(isFeedbackMine);
  await tx.update(aiProposalComments).set(blank).where(isCommentMine);
}

// The database cascades the deletion of whatever depends on the account. This does what it
// can't: redo other people's counts and delete the files. Returns false if it would leave
// the site with nobody to run it.
export async function deleteAccount(userId: string): Promise<boolean> {
  const images = await getDb().transaction(async (tx) => {
    // Locked, so two people can't leave at the same time and leave nobody.
    const admins = await tx.select({ id: users.id }).from(users).where(eq(users.role, "ADMIN")).for("update");
    if (admins.length === 1 && admins[0]?.id === userId) return null;

    const myGames = tx.select({ id: games.id }).from(games).where(eq(games.authorId, userId));
    await eraseMessages(tx, userId);

    // What they uploaded to someone else's game while editing it stays with that game.
    await tx
      .update(uploads)
      .set({ userId: sql`(select author_id from games where games.id = ${uploads.gameId})` })
      .where(and(eq(uploads.userId, userId), sql`${uploads.gameId} is not null`));
    const removed = await tx
      .delete(uploads)
      .where(or(eq(uploads.userId, userId), inArray(uploads.gameId, myGames)))
      .returning({ url: uploads.url });

    const [voted, reviewed, helped, proposals] = await Promise.all([
      tx.select({ id: gameUpvotes.gameId }).from(gameUpvotes).where(eq(gameUpvotes.userId, userId)),
      tx.select({ id: gameReviews.gameId }).from(gameReviews).where(eq(gameReviews.userId, userId)),
      tx
        .select({ id: gameFeedbackVotes.feedbackId })
        .from(gameFeedbackVotes)
        .where(eq(gameFeedbackVotes.userId, userId)),
      tx.select({ id: aiProposalVotes.proposalId }).from(aiProposalVotes).where(eq(aiProposalVotes.userId, userId)),
    ]);

    // Other people's ideas that led to one of their games no longer appear as published.
    await tx
      .update(aiProposals)
      .set({ status: "IN_DEVELOPMENT" })
      .where(and(eq(aiProposals.status, "RELEASED"), inArray(aiProposals.linkedGameId, myGames)));
    await tx.delete(users).where(eq(users.id, userId));

    // Always in the same order, so two simultaneous deletions don't block each other.
    for (const id of [...new Set([...voted, ...reviewed].map((row) => row.id))].sort()) {
      await lockGame(tx, id);
      await recalculateRating(tx, id);
      await tx
        .update(games)
        .set({ upvotesCount: sql`(select count(*) from ${gameUpvotes} where ${gameUpvotes.gameId} = ${id})` })
        .where(eq(games.id, id));
    }
    for (const { id } of helped) {
      await tx
        .update(gameFeedback)
        .set({
          helpfulCount: sql`(select count(*) from ${gameFeedbackVotes} where ${gameFeedbackVotes.feedbackId} = ${id})`,
        })
        .where(eq(gameFeedback.id, id));
    }
    for (const { id } of proposals) {
      await tx
        .update(aiProposals)
        .set({
          upvotesCount: sql`(select count(*) from ${aiProposalVotes} where ${aiProposalVotes.proposalId} = ${id})`,
        })
        .where(eq(aiProposals.id, id));
    }
    return removed;
  });

  if (!images) return false;

  // The account no longer exists: if a file fails, it's logged and the rest continues.
  const results = await Promise.allSettled(images.map(({ url }) => getStorage().remove(fileName(url))));
  for (const result of results) {
    if (result.status === "rejected") console.error("Could not delete an image:", result.reason);
  }
  return true;
}
