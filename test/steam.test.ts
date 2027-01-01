import assert from "node:assert/strict";
import { randomInt, randomUUID } from "node:crypto";
import { after, before, describe, mock, test } from "node:test";
import { eq, inArray } from "drizzle-orm";

// Tests against a real PostgreSQL. Skipped without TEST_DATABASE_URL. Steam's answers are
// simulated, with the same shape as the real ones.
const url = process.env.TEST_DATABASE_URL;
if (url && !/test/i.test(new URL(url).pathname)) {
  throw new Error("TEST_DATABASE_URL must point to a database with 'test' in its name, so real data is never touched.");
}
if (url) process.env.DATABASE_URL = url;
process.env.APP_URL ??= "http://localhost:3000";

describe("Steam data", { skip: !url && "set TEST_DATABASE_URL to run them" }, async () => {
  const { getDb } = await import("@/db");
  const { games, repoStats, users } = await import("@/db/schema");
  const { getSteamStats } = await import("@/server/steam-stats");
  const { dueGames } = await import("@/server/external-stats");
  const { changedIn, lastChangeAt } = await import("@/server/rankings");
  const appId = () => String(randomInt(1_000_000_000, 4_000_000_000));
  const [released, upcoming, unknown] = [appId(), appId(), appId()];
  const page = (id: string) => `https://store.steampowered.com/app/${id}`;
  const newsAt = Math.floor(Date.now() / 1000) - 3600;
  const requests: string[] = [];
  let authorId = "";

  before(async () => {
    mock.method(globalThis, "fetch", async (address: string) => {
      requests.push(address);
      const { pathname, searchParams } = new URL(address);
      const query = JSON.parse(searchParams.get("input_json") ?? "{}");
      const id = searchParams.get("appids") ?? searchParams.get("appid") ?? String(query.appid);
      const isReleased = id === released;
      if (pathname === "/api/appdetails") {
        if (id === unknown) return Response.json({ [id]: { success: false } });
        const release_date = { coming_soon: !isReleased, date: isReleased ? "Feb 26, 2016" : "Mar 4, 2027" };
        return Response.json({ [id]: { success: true, data: { release_date } } });
      }
      if (pathname.startsWith("/IUserReviewsService/GetAppReviews/")) {
        if (id === unknown) return Response.json({ response: {} });
        const query_summary = isReleased
          ? { num_reviews: 1, total_positive: 90, total_negative: 10, total_reviews: 100 }
          : { num_reviews: 0, total_positive: 0, total_negative: 0, total_reviews: 0 };
        return Response.json({ response: { query_summary } });
      }
      if (pathname.startsWith("/ISteamNews/")) {
        return Response.json({ appnews: { newsitems: isReleased ? [{ date: newsAt }] : [] } });
      }
      if (pathname.startsWith("/ISteamUserStats/")) {
        return isReleased
          ? Response.json({ response: { player_count: 84, result: 1 } })
          : Response.json({ response: { result: 42 } }, { status: 404 });
      }
      throw new Error(`Unexpected request: ${address}`);
    });
    const name = `steam_${randomUUID().slice(0, 8)}`;
    const [author] = await getDb()
      .insert(users)
      .values({ username: name, email: `${name}@example.org` })
      .returning({ id: users.id });
    assert.ok(author);
    authorId = author.id;
    await getDb()
      .insert(games)
      .values({
        slug: name,
        authorId,
        title: name,
        summary: "A test game",
        descriptionMd: "A test game",
        genre: ["puzzle"],
        licenseCode: "MIT",
        engine: "godot",
        platforms: ["windows", "steam"],
        status: "BETA",
        repoUrl: `https://git.example.org/${name}`,
        steamUrl: page(released),
        thumbnailUrl: "/seed/test.webp",
        createdAt: new Date(Date.now() - 864e5),
        updatedAt: new Date(Date.now() - 864e5),
      });
  });

  after(async () => {
    mock.restoreAll();
    await getDb().delete(users).where(eq(users.id, authorId));
    await getDb()
      .delete(repoStats)
      .where(inArray(repoStats.repoUrl, [released, upcoming, unknown].map(page)));
    await getDb().$client.end();
  });

  const change = async () => {
    const [row] = await getDb().select({ changedIn, lastChangeAt }).from(games).where(eq(games.authorId, authorId));
    return row;
  };

  test("reads a released game once, and its news counts as a change", async () => {
    assert.ok((await dueGames(games.steamUrl, page(""))).includes(page(released)));
    assert.equal((await change())?.changedIn, "page");
    const expected = {
      playing: 84,
      reviews: 100,
      positive: 90,
      comingSoon: false,
      releaseDate: null,
      lastActivityAt: new Date(newsAt * 1000).toISOString(),
    };
    assert.deepEqual(await getSteamStats(page(released)), expected);
    assert.deepEqual(await getSteamStats(page(released)), expected);
    assert.equal(requests.length, 4);
    assert.ok(!(await dueGames(games.steamUrl, page(""))).includes(page(released)));
    assert.equal((await change())?.changedIn, "steam");
    assert.equal((await change())?.lastChangeAt.getTime(), newsAt * 1000);
  });

  test("a game that isn't out yet has a date and no players", async () => {
    assert.deepEqual(await getSteamStats(page(upcoming)), {
      playing: null,
      reviews: 0,
      positive: null,
      comingSoon: true,
      releaseDate: "2027-03-04T00:00:00.000Z",
      lastActivityAt: null,
    });
  });

  test("a game Steam doesn't know shows no figures", async () => {
    assert.equal(await getSteamStats(page(unknown)), null);
    assert.equal(await getSteamStats("https://example.org/app/1"), null);
  });
});
