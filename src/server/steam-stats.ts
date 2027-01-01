import "server-only";
import { z } from "zod";
import { games } from "@/db/schema";
import { STEAM_GAMES, type SteamStats, steamAppId } from "@/lib/steam";
import { dueGames, readJson, readThrough, watch } from "./external-stats";

const API = "https://api.steampowered.com";

const details = z.record(
  z.string(),
  z.object({ data: z.object({ release_date: z.object({ coming_soon: z.boolean(), date: z.string() }) }) }),
);
const players = z.object({ response: z.object({ player_count: z.number() }) });
const reviews = z.object({
  response: z.object({ query_summary: z.object({ total_positive: z.number(), total_reviews: z.number() }) }),
});
const news = z.object({ appnews: z.object({ newsitems: z.array(z.object({ date: z.number() })) }) });

// Steam writes dates in many ways: "Mar 4, 2027", "Q1 2027", "To be announced". Only the
// first is a day.
function exactDay(text: string): string | null {
  if (!/^[A-Z][a-z]{2} \d{1,2}, \d{4}$/.test(text)) return null;
  const day = new Date(`${text} UTC`);
  return Number.isNaN(day.getTime()) ? null : day.toISOString();
}

// Steam publishes this data without a key. A game that doesn't exist comes without details,
// so its shape doesn't match and it counts as a failure.
async function readSteam(appId: string): Promise<SteamStats> {
  const query = { appid: Number(appId), languages: ["all"], purchase_type: 1, num_per_page: 1 };
  const [store, score, posts] = await Promise.all([
    readJson(`https://store.steampowered.com/api/appdetails?appids=${appId}&filters=release_date&l=english`, details),
    readJson(
      `${API}/IUserReviewsService/GetAppReviews/v1/?input_json=${encodeURIComponent(JSON.stringify(query))}`,
      reviews,
    ),
    readJson(
      `${API}/ISteamNews/GetNewsForApp/v2/?appid=${appId}&count=1&maxlength=1&feeds=steam_community_announcements`,
      news,
    ),
  ]);
  const release = store[appId]?.data.release_date;
  if (!release) throw new Error("Steam answered about another game");
  const { total_positive, total_reviews } = score.response.query_summary;
  const [latest] = posts.appnews.newsitems;
  return {
    // Steam has no count for a game that isn't out.
    playing: release.coming_soon
      ? null
      : (await readJson(`${API}/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=${appId}`, players)).response
          .player_count,
    reviews: total_reviews,
    positive: total_reviews > 0 ? Math.round((total_positive / total_reviews) * 100) : null,
    comingSoon: release.coming_soon,
    releaseDate: release.coming_soon ? exactDay(release.date) : null,
    lastActivityAt: latest ? new Date(latest.date * 1000).toISOString() : null,
  };
}

export async function getSteamStats(steamUrl: string | null): Promise<SteamStats | null> {
  const appId = steamAppId(steamUrl);
  return steamUrl && appId ? readThrough(steamUrl, () => readSteam(appId)) : null;
}

export const watchSteam = () =>
  watch("the Steam games", async () => {
    for (const url of await dueGames(games.steamUrl, STEAM_GAMES)) await getSteamStats(url);
  });
