import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, before, describe, test } from "node:test";
import { eq, inArray } from "drizzle-orm";
import { games, gameReviews, reports, users } from "@/db/schema";

// Tests against a real PostgreSQL. Skipped without TEST_DATABASE_URL.
const url = process.env.TEST_DATABASE_URL;
if (url && !/test/i.test(new URL(url).pathname)) {
  throw new Error("TEST_DATABASE_URL must point to a database with 'test' in its name, so real data is never touched.");
}
if (url) process.env.DATABASE_URL = url;

describe("moderation and limits", { skip: !url && "set TEST_DATABASE_URL to run them" }, async () => {
  const { getDb } = await import("@/db");
  const { closeReports, createReport, getOpenReports, setFeatured, setHidden } = await import("@/server/moderation");
  const { lockGame, recalculateRating } = await import("@/server/ratings");
  const { getPublishedGame } = await import("@/server/game-queries");
  const { getHomeReviews, getLatestReviews } = await import("@/server/community-queries");
  const { rateLimit } = await import("@/lib/rate-limit");

  const tag = randomBytes(4).toString("hex");
  const slug = `game-${tag}`;
  let ids: string[] = [];
  let gameId = "";
  const [author, player, other] = [0, 1, 2].map((index) => () => ids[index] ?? "");
  const readGame = async () => {
    const [game] = await getDb().select().from(games).where(eq(games.id, gameId));
    assert.ok(game);
    return game;
  };

  before(async () => {
    const created = await getDb()
      .insert(users)
      .values(
        ["author", "player", "other"].map((name) => ({ username: `${name}_${tag}`, email: `${name}@${tag}.test` })),
      )
      .returning({ id: users.id });
    ids = created.map(({ id }) => id);
    const [game] = await getDb()
      .insert(games)
      .values({
        slug,
        authorId: author!(),
        title: "Test game",
        summary: "Used by the tests.",
        descriptionMd: "Nothing to tell here.",
        genre: ["puzzle"],
        platforms: ["web"],
        licenseCode: "MIT",
        engine: "html5",
        status: "BETA",
        repoUrl: "https://example.org/repo",
        thumbnailUrl: "/seed/salt-lighthouse.webp",
      })
      .returning({ id: games.id });
    gameId = game?.id ?? "";
  });

  after(async () => {
    await getDb().delete(users).where(inArray(users.id, ids));
    await getDb().$client.end();
  });

  test("hiding a rating takes it out of the average and showing it puts it back", async () => {
    const saved = await getDb().transaction(async (tx) => {
      await lockGame(tx, gameId);
      const rows = await tx
        .insert(gameReviews)
        .values([
          { gameId, userId: player!(), scoreOverall: 5, bodyMd: "Lovely." },
          { gameId, userId: other!(), scoreOverall: 1, bodyMd: "Awful." },
        ])
        .returning({ id: gameReviews.id });
      await recalculateRating(tx, gameId);
      return rows;
    });
    assert.equal((await readGame()).avgRating, 3);
    const onHome = async () =>
      (await getHomeReviews(50)).filter((review) => review.slug === slug).map((review) => review.body);
    const onPage = async () => (await getLatestReviews(gameId)).map((review) => review.bodyMd);
    assert.deepEqual((await onHome()).sort(), ["Awful.", "Lovely."]);
    assert.deepEqual((await onPage()).sort(), ["Awful.", "Lovely."]);

    const target = { type: "REVIEW" as const, id: saved[1]?.id ?? "" };
    await setHidden(target, true);
    const hidden = await readGame();
    assert.deepEqual([hidden.avgRating, hidden.ratingsCount], [5, 1]);
    assert.deepEqual([await onHome(), await onPage()], [["Lovely."], ["Lovely."]]);
    await setHidden(target, false);
    assert.equal((await readGame()).ratingsCount, 2);
  });

  test("reporting the same thing twice counts once, and you can't report your own", async () => {
    const target = { type: "GAME" as const, id: gameId };
    const spam = { reason: "SPAM" as const, details: null };
    assert.equal(await createReport(author!(), target, spam), "own");
    const outcomes = await Promise.all([1, 2, 3].map(() => createReport(player!(), target, spam)));
    assert.deepEqual(outcomes, ["created", "created", "created"]);
    await createReport(other!(), target, spam);

    const { groups } = await getOpenReports(1);
    assert.equal(groups.find((group) => group.target.id === gameId)?.reports.length, 2);

    await closeReports(author!(), target, "DISMISSED");
    const rows = await getDb().select().from(reports).where(eq(reports.targetId, gameId));
    assert.ok(rows.every((row) => row.status === "DISMISSED" && row.resolvedAt));
  });

  test("a hidden game is no longer public and stops being featured", async () => {
    assert.equal(await setFeatured(gameId, true), true);
    await setHidden({ type: "GAME", id: gameId }, true);
    assert.equal(await getPublishedGame(slug), null);
    assert.ok((await getHomeReviews(50)).every((review) => review.slug !== slug));
    assert.equal((await readGame()).isFeatured, false);
    assert.equal(await setFeatured(gameId, true), false);
    assert.equal(
      await createReport(player!(), { type: "GAME", id: gameId }, { reason: "SPAM", details: null }),
      "gone",
    );
  });

  test("the usage limit holds up under simultaneous requests", async () => {
    const results = await Promise.all(Array.from({ length: 12 }, () => rateLimit(`test:${tag}`, 5, 60)));
    assert.equal(results.filter((result) => result.allowed).length, 5);
  });
});
