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

// --- Contraseña ------------------------------------------------------------

export async function getPasswordHash(userId: string): Promise<string | null> {
  const [user] = await getDb().select({ hash: users.passwordHash }).from(users).where(eq(users.id, userId));
  return user?.hash ?? null;
}

// Cambiarla cierra todas las sesiones y anula los enlaces pendientes: si alguien
// más había entrado en la cuenta, se queda fuera.
async function replacePassword(tx: Transaction, userId: string, passwordHash: string): Promise<void> {
  await tx.update(users).set({ passwordHash }).where(eq(users.id, userId));
  await tx.delete(sessions).where(eq(sessions.userId, userId));
  await tx.delete(passwordResets).where(eq(passwordResets.userId, userId));
}

export const setPassword = (userId: string, passwordHash: string): Promise<void> =>
  getDb().transaction((tx) => replacePassword(tx, userId, passwordHash));

// Cada enlace nuevo anula el anterior.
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

// Borrar el enlace al leerlo impide usarlo dos veces, aunque lleguen a la vez.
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

// --- Borrar la cuenta ------------------------------------------------------

// Sus mensajes desaparecen, salvo los que sostienen respuestas: esos se quedan
// vacíos y sin autor para no borrar lo que escribieron otras personas.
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

// La base de datos borra en cascada lo que depende de la cuenta. Aquí se hace lo
// que no puede: rehacer los recuentos ajenos y borrar los archivos.
// Devuelve false si dejaría la web sin nadie que la administre.
export async function deleteAccount(userId: string): Promise<boolean> {
  const images = await getDb().transaction(async (tx) => {
    // Bloqueadas, para que dos personas no se den de baja a la vez y no quede ninguna.
    const admins = await tx.select({ id: users.id }).from(users).where(eq(users.role, "ADMIN")).for("update");
    if (admins.length === 1 && admins[0]?.id === userId) return null;

    const myGames = tx.select({ id: games.id }).from(games).where(eq(games.authorId, userId));
    await eraseMessages(tx, userId);

    // Lo que subió a un juego de otra persona, al editarlo, se lo queda ese juego.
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

    // Las ideas de otras personas que dieron un juego suyo dejan de figurar como publicadas.
    await tx
      .update(aiProposals)
      .set({ status: "IN_DEVELOPMENT" })
      .where(and(eq(aiProposals.status, "RELEASED"), inArray(aiProposals.linkedGameId, myGames)));
    await tx.delete(users).where(eq(users.id, userId));

    // Siempre en el mismo orden, para que dos bajas a la vez no se bloqueen.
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

  // La cuenta ya no existe: si falla un archivo, se anota y se sigue con el resto.
  const results = await Promise.allSettled(images.map(({ url }) => getStorage().remove(fileName(url))));
  for (const result of results) {
    if (result.status === "rejected") console.error("No se pudo borrar una imagen:", result.reason);
  }
  return true;
}
