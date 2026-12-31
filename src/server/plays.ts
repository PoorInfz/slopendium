import "server-only";
import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { gamePlayDays, gamePlayers, games } from "@/db/schema";

export async function recordPlay(gameId: string, userId: string | undefined): Promise<void> {
  const today = sql`current_date`;
  await getDb().transaction(async (tx) => {
    await tx
      .update(games)
      .set({ playsCount: sql`${games.playsCount} + 1` })
      .where(eq(games.id, gameId));
    await tx
      .insert(gamePlayDays)
      .values({ gameId, day: today, plays: 1 })
      .onConflictDoUpdate({
        target: [gamePlayDays.gameId, gamePlayDays.day],
        set: { plays: sql`${gamePlayDays.plays} + 1` },
      });
    if (!userId) return;
    await tx
      .insert(gamePlayers)
      .values({ gameId, userId, firstDay: today, lastDay: today })
      .onConflictDoUpdate({
        target: [gamePlayers.gameId, gamePlayers.userId],
        set: { lastDay: today, daysPlayed: sql`${gamePlayers.daysPlayed} + 1` },
        // Varias partidas el mismo día cuentan como un solo día.
        setWhere: sql`${gamePlayers.lastDay} < current_date`,
      });
  });
}
