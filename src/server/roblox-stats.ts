import "server-only";
import { z } from "zod";
import { games } from "@/db/schema";
import { ROBLOX_GAMES, type RobloxStats, robloxPlaceId } from "@/lib/roblox";
import { dueGames, readJson, readThrough, watch } from "./external-stats";

const universe = z.object({ universeId: z.number() });
const details = z.object({
  data: z.tuple([z.object({ playing: z.number(), visits: z.number(), updated: z.iso.datetime() })]),
});
const votes = z.object({ data: z.tuple([z.object({ upVotes: z.number(), downVotes: z.number() })]) });

// Roblox publishes this data without a key. A game that's private or deleted isn't in the
// answer, so its shape doesn't match and it counts as a failure.
async function readRoblox(placeId: string): Promise<RobloxStats> {
  const { universeId } = await readJson(`https://apis.roblox.com/universes/v1/places/${placeId}/universe`, universe);
  const [game, score] = await Promise.all([
    readJson(`https://games.roblox.com/v1/games?universeIds=${universeId}`, details),
    readJson(`https://games.roblox.com/v1/games/votes?universeIds=${universeId}`, votes),
  ]);
  const [{ playing, visits, updated }] = game.data;
  const [{ upVotes, downVotes }] = score.data;
  const total = upVotes + downVotes;
  return { playing, visits, liked: total > 0 ? Math.round((upVotes / total) * 100) : null, lastActivityAt: updated };
}

export async function getRobloxStats(gameUrl: string | null): Promise<RobloxStats | null> {
  const placeId = robloxPlaceId(gameUrl);
  return gameUrl && placeId ? readThrough(gameUrl, () => readRoblox(placeId)) : null;
}

export const watchRoblox = () =>
  watch("the Roblox games", async () => {
    for (const url of await dueGames(games.demoUrl, ROBLOX_GAMES)) await getRobloxStats(url);
  });
