import { randomBytes } from "node:crypto";
import { count, eq, inArray, sql } from "drizzle-orm";
import * as t from "../src/db/schema";
import { hashPassword } from "../src/lib/auth/password";
import { openDatabase, run } from "./client";
import { DEMO_GAMES, DEMO_PROPOSALS, DEMO_REPORTS, DEMO_USERS, type DemoUsername } from "./seed-data";

const HOUR = 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(Date.now() - days * 24 * HOUR);
const dayAgo = (days: number) => daysAgo(days).toISOString().slice(0, 10);
const usernames = DEMO_USERS.map((user) => user.username);
const demoEmail = (username: string) => `${username}@demo.example.org`;

function first<Row>(rows: Row[]): Row {
  const [row] = rows;
  if (!row) throw new Error("La inserción no devolvió ninguna fila");
  return row;
}

run(async () => {
  const reset = process.argv.includes("--reset");
  const password = process.env.SEED_PASSWORD || randomBytes(9).toString("base64url");
  if (password.length < 10) throw new Error("SEED_PASSWORD necesita al menos 10 caracteres.");

  const { db, close } = openDatabase();
  try {
    // Todo o nada: si algo falla, la base queda como estaba.
    const seeded = await db.transaction(async (tx) => {
      const isDemo = inArray(t.users.email, usernames.map(demoEmail));
      if (reset) {
        // El contenido de las cuentas de ejemplo se borra en cascada.
        await tx.delete(t.users).where(isDemo);
      } else {
        const existing = first(await tx.select({ total: count() }).from(t.users).where(isDemo));
        if (existing.total > 0) return false;
      }

      const passwordHash = await hashPassword(password);
      const created = await tx
        .insert(t.users)
        .values(
          DEMO_USERS.map((user) => ({
            ...user,
            email: demoEmail(user.username),
            passwordHash,
            createdAt: daysAgo(200),
          })),
        )
        .returning({ id: t.users.id, username: t.users.username });
      const ids = new Map(created.map((user) => [user.username, user.id]));
      const userId = (username: DemoUsername) => {
        const id = ids.get(username);
        if (!id) throw new Error(`Usuario de ejemplo desconocido: ${username}`);
        return id;
      };

      for (const game of DEMO_GAMES) {
        const createdAt = daysAgo(game.daysAgo);
        const { id: gameId } = first(
          await tx
            .insert(t.games)
            .values({
              ...game.values,
              authorId: userId(game.author),
              creatorX: DEMO_USERS.find((user) => user.username === game.author)?.xHandle,
              createdAt,
              updatedAt: game.editedDaysAgo === undefined ? createdAt : daysAgo(game.editedDaysAgo),
            })
            .returning({ id: t.games.id }),
        );
        await tx.insert(t.gameUpvotes).values(
          game.upvotes.map((user, index) => ({
            userId: userId(user),
            gameId,
            // Repartidos entre la publicación y hoy.
            createdAt: daysAgo((game.daysAgo * index) / game.upvotes.length),
          })),
        );
        if (game.recentPlays) {
          await tx
            .insert(t.gamePlayDays)
            .values(game.recentPlays.map((plays, index) => ({ gameId, day: dayAgo(index), plays })));
        }
        if (game.players) {
          await tx.insert(t.gamePlayers).values(
            Object.entries(game.players).map(([user, daysPlayed = 1]) => ({
              gameId,
              userId: userId(user as DemoUsername),
              firstDay: dayAgo(daysPlayed + 2),
              lastDay: dayAgo(2),
              daysPlayed,
            })),
          );
        }
        if (game.favorites) {
          await tx.insert(t.gameFavorites).values(game.favorites.map((user) => ({ userId: userId(user), gameId })));
        }
        await tx.insert(t.gameReviews).values(
          game.reviews.map((review, index) => {
            const reviewedAt = daysAgo(game.daysAgo * (0.8 - index * 0.15));
            return {
              gameId,
              userId: userId(review.author),
              scoreOverall: review.overall,
              scoreGameplay: review.gameplay,
              scoreOriginality: review.originality,
              scoreArtAudio: review.artAudio,
              scoreDocs: review.docs,
              bodyMd: review.body,
              createdAt: reviewedAt,
              updatedAt: reviewedAt,
            };
          }),
        );

        for (const thread of game.feedback) {
          const postedAt = daysAgo(thread.daysAgo);
          const { id: threadId } = first(
            await tx
              .insert(t.gameFeedback)
              .values({
                gameId,
                authorId: userId(thread.author),
                category: thread.category,
                status: thread.status,
                bodyMd: thread.body,
                createdAt: postedAt,
                updatedAt: postedAt,
              })
              .returning({ id: t.gameFeedback.id }),
          );
          for (const [index, reply] of (thread.replies ?? []).entries()) {
            const repliedAt = new Date(postedAt.getTime() + (index + 1) * 5 * HOUR);
            await tx.insert(t.gameFeedback).values({
              gameId,
              authorId: userId(reply.author),
              parentId: threadId,
              category: thread.category,
              bodyMd: reply.body,
              createdAt: repliedAt,
              updatedAt: repliedAt,
            });
          }
          if (thread.helpful) {
            await tx
              .insert(t.gameFeedbackVotes)
              .values(thread.helpful.map((user) => ({ userId: userId(user), feedbackId: threadId })));
          }
        }
      }

      for (const proposal of DEMO_PROPOSALS) {
        const createdAt = daysAgo(proposal.daysAgo);
        const { id: proposalId } = first(
          await tx
            .insert(t.aiProposals)
            .values({ ...proposal.values, authorId: userId(proposal.author), createdAt, updatedAt: createdAt })
            .returning({ id: t.aiProposals.id }),
        );
        await tx
          .insert(t.aiProposalVotes)
          .values(
            proposal.votes.map((vote) => ({ userId: userId(vote.user), proposalId, createdAt: daysAgo(vote.daysAgo) })),
          );
        await tx
          .insert(t.aiProposalCollaborators)
          .values(
            proposal.collaborators.map(({ user, role, note }) => ({ proposalId, userId: userId(user), role, note })),
          );

        for (const comment of proposal.comments) {
          const postedAt = daysAgo(comment.daysAgo);
          const { id: commentId } = first(
            await tx
              .insert(t.aiProposalComments)
              .values({
                proposalId,
                authorId: userId(comment.author),
                category: comment.category,
                bodyMd: comment.body,
                createdAt: postedAt,
                updatedAt: postedAt,
              })
              .returning({ id: t.aiProposalComments.id }),
          );
          for (const [index, reply] of (comment.replies ?? []).entries()) {
            const repliedAt = new Date(postedAt.getTime() + (index + 1) * 5 * HOUR);
            await tx.insert(t.aiProposalComments).values({
              proposalId,
              authorId: userId(reply.author),
              parentId: commentId,
              category: comment.category,
              bodyMd: reply.body,
              createdAt: repliedAt,
              updatedAt: repliedAt,
            });
          }
        }
      }

      // Los remixes se enlazan al final, cuando ya existen los dos extremos.
      for (const { values, remixOf } of DEMO_GAMES) {
        if (!remixOf) continue;
        const [proposal] = await tx
          .select({ id: t.aiProposals.id })
          .from(t.aiProposals)
          .where(eq(t.aiProposals.slug, remixOf));
        await tx.update(t.games).set({ remixOfProposalId: proposal?.id }).where(eq(t.games.slug, values.slug));
      }
      for (const { values, remixOf } of DEMO_PROPOSALS) {
        if (!remixOf) continue;
        const [game] = await tx.select({ id: t.games.id }).from(t.games).where(eq(t.games.slug, remixOf));
        await tx.update(t.aiProposals).set({ remixOfGameId: game?.id }).where(eq(t.aiProposals.slug, values.slug));
      }

      for (const { reporter, slug, reason, details, daysAgo: days } of DEMO_REPORTS) {
        const game = first(await tx.select({ id: t.games.id }).from(t.games).where(eq(t.games.slug, slug)));
        await tx.insert(t.reports).values({
          reporterId: userId(reporter),
          targetType: "GAME",
          targetId: game.id,
          reason,
          details,
          createdAt: daysAgo(days),
        });
      }

      // Los totales salen de las filas reales, no de números escritos a mano.
      const demoIds = [...ids.values()];
      await tx
        .update(t.games)
        .set({
          upvotesCount: sql`(select count(*) from game_upvotes v where v.game_id = games.id)`,
          ratingsCount: sql`(select count(*) from game_reviews r where r.game_id = games.id and not r.is_hidden)`,
          avgRating: sql`(select coalesce(avg(r.score_overall), 0) from game_reviews r where r.game_id = games.id and not r.is_hidden)`,
        })
        .where(inArray(t.games.authorId, demoIds));
      await tx
        .update(t.gameFeedback)
        .set({ helpfulCount: sql`(select count(*) from game_feedback_votes v where v.feedback_id = game_feedback.id)` })
        .where(inArray(t.gameFeedback.authorId, demoIds));
      await tx
        .update(t.aiProposals)
        .set({ upvotesCount: sql`(select count(*) from ai_proposal_votes v where v.proposal_id = ai_proposals.id)` })
        .where(inArray(t.aiProposals.authorId, demoIds));
      return true;
    });

    if (!seeded) {
      console.log("Los datos de ejemplo ya estaban cargados. Usa --reset para volver a crearlos.");
      return;
    }
    console.log(`Datos de ejemplo cargados: ${DEMO_GAMES.length} juegos y ${DEMO_PROPOSALS.length} propuestas.`);
    console.log(`Cuentas: ${usernames.join(", ")}`);
    console.log(process.env.SEED_PASSWORD ? "Contraseña: la de SEED_PASSWORD" : `Contraseña de todas: ${password}`);
  } finally {
    await close();
  }
});
