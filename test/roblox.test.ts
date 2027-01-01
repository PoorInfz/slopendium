import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, describe, mock, test } from "node:test";
import { inArray } from "drizzle-orm";

// Tests against a real PostgreSQL. Skipped without TEST_DATABASE_URL. Roblox's answers are
// simulated, with the same shape as the real ones.
const url = process.env.TEST_DATABASE_URL;
if (url && !/test/i.test(new URL(url).pathname)) {
  throw new Error("TEST_DATABASE_URL must point to a database with 'test' in its name, so real data is never touched.");
}
if (url) process.env.DATABASE_URL = url;
process.env.APP_URL ??= "http://localhost:3000";

describe("Roblox data", { skip: !url && "set TEST_DATABASE_URL to run them" }, async () => {
  const { getDb } = await import("@/db");
  const { repoStats } = await import("@/db/schema");
  const { getRobloxStats } = await import("@/server/roblox-stats");
  const placeId = () => String(BigInt(`0x${randomUUID().slice(0, 8)}`) + 1n);
  const good = `https://www.roblox.com/games/${placeId()}`;
  const gone = `https://www.roblox.com/games/${placeId()}`;
  let isGone = false;
  const requests: string[] = [];

  before(() => {
    mock.method(globalThis, "fetch", async (address: string) => {
      requests.push(address);
      if (address.startsWith("https://apis.roblox.com/")) return Response.json({ universeId: isGone ? null : 7 });
      if (address === "https://games.roblox.com/v1/games?universeIds=7") {
        return Response.json({ data: [{ id: 7, playing: 12, visits: 3400, updated: "2026-12-30T01:00:02.66Z" }] });
      }
      if (address === "https://games.roblox.com/v1/games/votes?universeIds=7") {
        return Response.json({ data: [{ id: 7, upVotes: 90, downVotes: 10 }] });
      }
      throw new Error(`Unexpected request: ${address}`);
    });
  });

  after(async () => {
    mock.restoreAll();
    await getDb()
      .delete(repoStats)
      .where(inArray(repoStats.repoUrl, [good, gone]));
    await getDb().$client.end();
  });

  test("reads the figures once and keeps them for the next visits", async () => {
    const expected = { playing: 12, visits: 3400, liked: 90, lastActivityAt: "2026-12-30T01:00:02.66Z" };
    assert.deepEqual(await getRobloxStats(good), expected);
    assert.deepEqual(await getRobloxStats(good), expected);
    assert.equal(requests.length, 3);
  });

  test("a game that no longer exists shows no figures", async () => {
    isGone = true;
    assert.equal(await getRobloxStats(gone), null);
  });

  test("other addresses are never requested", async () => {
    const before = requests.length;
    assert.equal(await getRobloxStats("https://example.org/games/1"), null);
    assert.equal(await getRobloxStats(null), null);
    assert.equal(requests.length, before);
  });
});
