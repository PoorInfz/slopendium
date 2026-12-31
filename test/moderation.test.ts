import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, before, describe, test } from "node:test";
import { eq, inArray } from "drizzle-orm";
import { games, gameReviews, reports, users } from "@/db/schema";

// Pruebas con PostgreSQL de verdad. Sin TEST_DATABASE_URL se omiten.
const url = process.env.TEST_DATABASE_URL;
if (url && !/test/i.test(new URL(url).pathname)) {
  throw new Error("TEST_DATABASE_URL debe apuntar a una base con «test» en el nombre, para no tocar datos reales.");
}
if (url) process.env.DATABASE_URL = url;

describe("moderación y límites", { skip: !url && "define TEST_DATABASE_URL para ejecutarlas" }, async () => {
  const { getDb } = await import("@/db");
  const { closeReports, createReport, getOpenReports, setFeatured, setHidden } = await import("@/server/moderation");
  const { lockGame, recalculateRating } = await import("@/server/ratings");
  const { getPublishedGame } = await import("@/server/game-queries");
  const { rateLimit } = await import("@/lib/rate-limit");

  const tag = randomBytes(4).toString("hex");
  const slug = `juego-${tag}`;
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
        ["autora", "jugador", "otra"].map((name) => ({ username: `${name}_${tag}`, email: `${name}@${tag}.test` })),
      )
      .returning({ id: users.id });
    ids = created.map(({ id }) => id);
    const [game] = await getDb()
      .insert(games)
      .values({
        slug,
        authorId: author!(),
        title: "Juego de prueba",
        summary: "Sirve para las pruebas.",
        descriptionMd: "Nada que contar por aquí.",
        genre: ["puzzle"],
        platforms: ["web"],
        licenseCode: "MIT",
        engine: "html5",
        status: "BETA",
        repoUrl: "https://example.org/repo",
        thumbnailUrl: "/seed/faro-de-sal.webp",
      })
      .returning({ id: games.id });
    gameId = game?.id ?? "";
  });

  after(async () => {
    await getDb().delete(users).where(inArray(users.id, ids));
    await getDb().$client.end();
  });

  test("ocultar una valoración la saca de la nota media y mostrarla la devuelve", async () => {
    const saved = await getDb().transaction(async (tx) => {
      await lockGame(tx, gameId);
      const rows = await tx
        .insert(gameReviews)
        .values([
          { gameId, userId: player!(), scoreOverall: 5 },
          { gameId, userId: other!(), scoreOverall: 1 },
        ])
        .returning({ id: gameReviews.id });
      await recalculateRating(tx, gameId);
      return rows;
    });
    assert.equal((await readGame()).avgRating, 3);

    const target = { type: "REVIEW" as const, id: saved[1]?.id ?? "" };
    await setHidden(target, true);
    const hidden = await readGame();
    assert.deepEqual([hidden.avgRating, hidden.ratingsCount], [5, 1]);
    await setHidden(target, false);
    assert.equal((await readGame()).ratingsCount, 2);
  });

  test("reportar dos veces lo mismo cuenta una, y lo propio no se reporta", async () => {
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

  test("un juego oculto deja de ser público y pierde el destacado", async () => {
    assert.equal(await setFeatured(gameId, true), true);
    await setHidden({ type: "GAME", id: gameId }, true);
    assert.equal(await getPublishedGame(slug), null);
    assert.equal((await readGame()).isFeatured, false);
    assert.equal(await setFeatured(gameId, true), false);
    assert.equal(
      await createReport(player!(), { type: "GAME", id: gameId }, { reason: "SPAM", details: null }),
      "gone",
    );
  });

  test("el límite de uso aguanta peticiones simultáneas", async () => {
    const results = await Promise.all(Array.from({ length: 12 }, () => rateLimit(`prueba:${tag}`, 5, 60)));
    assert.equal(results.filter((result) => result.allowed).length, 5);
  });
});
