import "server-only";
import { eq, sql } from "drizzle-orm";
import { gameReviews, games } from "@/db/schema";
import type { Transaction } from "./action-kit";

// Bloquear la fila del juego pone en cola los cambios simultáneos: así ningún
// recuento se calcula sin ver el voto o la valoración que acaba de entrar.
export const lockGame = (tx: Transaction, gameId: string) =>
  tx.select({ id: games.id }).from(games).where(eq(games.id, gameId)).for("update");

export async function recalculateRating(tx: Transaction, gameId: string): Promise<void> {
  const visible = sql`from ${gameReviews} where ${gameReviews.gameId} = ${gameId} and not ${gameReviews.isHidden}`;
  await tx
    .update(games)
    .set({
      ratingsCount: sql`(select count(*) ${visible})`,
      avgRating: sql`(select coalesce(avg(${gameReviews.scoreOverall}), 0) ${visible})`,
    })
    .where(eq(games.id, gameId));
}
