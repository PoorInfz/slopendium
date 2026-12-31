import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { access, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { eq, inArray } from "drizzle-orm";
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

// Pruebas con PostgreSQL de verdad. Sin TEST_DATABASE_URL se omiten.
const url = process.env.TEST_DATABASE_URL;
if (url && !/test/i.test(new URL(url).pathname)) {
  throw new Error("TEST_DATABASE_URL debe apuntar a una base con «test» en el nombre, para no tocar datos reales.");
}
if (url) process.env.DATABASE_URL = url;

describe("contraseña y baja", { skip: !url && "define TEST_DATABASE_URL para ejecutarlas" }, async () => {
  process.env.UPLOADS_DIR = await mkdtemp(join(tmpdir(), "slopendium-"));
  const { getDb } = await import("@/db");
  const account = await import("@/server/account-security");
  const { getFeedback } = await import("@/server/community-queries");

  const tag = randomBytes(4).toString("hex");
  const ids: Record<"leaver" | "other" | "third", string> = { leaver: "", other: "", third: "" };

  before(async () => {
    for (const name of ["leaver", "other", "third"] as const) {
      const [user] = await getDb()
        .insert(users)
        .values({ username: `${name}_${tag}`, email: `${name}@${tag}.test`, passwordHash: "antigua" })
        .returning({ id: users.id });
      ids[name] = user?.id ?? "";
    }
  });

  after(async () => {
    await getDb()
      .delete(users)
      .where(inArray(users.id, Object.values(ids)));
    await getDb().$client.end();
  });

  test("un enlace sirve una vez, cierra las sesiones y lo anula uno nuevo", async () => {
    const user = ids.other;
    await getDb()
      .insert(sessions)
      .values({ tokenHash: `s-${tag}`, userId: user, expiresAt: new Date(Date.now() + 60_000) });
    const old = await account.createPasswordReset(user);
    const token = await account.createPasswordReset(user);
    assert.equal(await account.isResetValid(old), false);
    assert.equal(await account.isResetValid(token), true);

    const attempts = await Promise.all([account.resetPassword(token, "nueva"), account.resetPassword(token, "nueva")]);
    assert.deepEqual(attempts.filter(Boolean), [user]);
    assert.equal(await account.getPasswordHash(user), "nueva");
    assert.equal((await getDb().select().from(sessions).where(eq(sessions.userId, user))).length, 0);
  });

  test("un enlace caducado no sirve", async () => {
    const token = await account.createPasswordReset(ids.other);
    await getDb()
      .update(passwordResets)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(passwordResets.userId, ids.other));
    assert.equal(await account.isResetValid(token), false);
    assert.equal(await account.resetPassword(token, "otra"), null);
  });

  test("borrar la cuenta quita lo suyo y respeta lo de los demás", async () => {
    const db = getDb();
    const { leaver, other, third } = ids;
    const makeGame = async (authorId: string, slug: string) => {
      const [game] = await db
        .insert(games)
        .values({
          slug: `${slug}-${tag}`,
          authorId,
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
          upvotesCount: 2,
          ratingsCount: 2,
          avgRating: 3,
        })
        .returning({ id: games.id });
      return game?.id ?? "";
    };
    const mine = await makeGame(leaver, "suyo");
    const theirs = await makeGame(other, "ajeno");
    await db.insert(gameUpvotes).values([leaver, third].map((userId) => ({ userId, gameId: theirs })));
    await db.insert(gameReviews).values([
      { gameId: theirs, userId: leaver, scoreOverall: 1 },
      { gameId: theirs, userId: third, scoreOverall: 5 },
    ]);

    const say = async (authorId: string, bodyMd: string, parentId?: string) => {
      const [row] = await db
        .insert(gameFeedback)
        .values({ gameId: theirs, authorId, bodyMd, parentId, helpfulCount: 1 })
        .returning({ id: gameFeedback.id });
      return row?.id ?? "";
    };
    const thread = await say(leaver, "Con respuesta");
    const reply = await say(third, "La respuesta", thread);
    const alone = await say(leaver, "Sin respuesta");
    await db.insert(gameFeedbackVotes).values({ userId: leaver, feedbackId: reply });

    const [idea] = await db
      .insert(aiProposals)
      .values({
        slug: `idea-${tag}`,
        authorId: other,
        title: "Una idea",
        pitch: "Una idea de prueba.",
        gddCoreLoopMd: "Nada que contar.",
        gddMechanicsMd: "Nada que contar.",
        genre: ["puzzle"],
        aiFocus: ["assisted_dev"],
        status: "RELEASED",
        linkedGameId: mine,
        upvotesCount: 1,
      })
      .returning({ id: aiProposals.id });
    const proposalId = idea?.id ?? "";
    await db.insert(aiProposalVotes).values({ userId: leaver, proposalId });
    const [comment] = await db
      .insert(aiProposalComments)
      .values({ proposalId, authorId: leaver, category: "TECH", bodyMd: "Aportación" })
      .returning({ id: aiProposalComments.id });

    const file = (letter: string) => `${letter.repeat(24)}${tag}.webp`;
    const path = (letter: string) => join(process.env.UPLOADS_DIR ?? "", file(letter));
    for (const letter of ["a", "b", "c"]) await writeFile(path(letter), "x");
    await db.insert(uploads).values([
      { url: `/uploads/${file("a")}`, userId: leaver, gameId: mine },
      { url: `/uploads/${file("b")}`, userId: leaver, gameId: theirs },
      { url: `/uploads/${file("c")}`, userId: leaver },
    ]);

    assert.equal(await account.deleteAccount(leaver), true);

    assert.equal((await db.select().from(users).where(eq(users.id, leaver))).length, 0);
    assert.equal((await db.select().from(games).where(eq(games.id, mine))).length, 0);
    const [game] = await db.select().from(games).where(eq(games.id, theirs));
    assert.deepEqual([game?.upvotesCount, game?.ratingsCount, game?.avgRating], [1, 1, 5]);

    const messages = new Map((await db.select().from(gameFeedback)).map((row) => [row.id, row]));
    assert.equal(messages.has(alone), false);
    assert.deepEqual([messages.get(thread)?.authorId, messages.get(thread)?.bodyMd], [null, ""]);
    assert.equal(messages.get(reply)?.helpfulCount, 0);
    const { threads } = await getFeedback(theirs, { page: 1 }, undefined);
    assert.deepEqual([threads.length, threads[0]?.bodyMd, threads[0]?.replies[0]?.bodyMd], [1, null, "La respuesta"]);

    const [proposal] = await db.select().from(aiProposals).where(eq(aiProposals.id, proposalId));
    assert.deepEqual([proposal?.status, proposal?.linkedGameId, proposal?.upvotesCount], ["IN_DEVELOPMENT", null, 0]);
    const comments = await db
      .select()
      .from(aiProposalComments)
      .where(eq(aiProposalComments.id, comment?.id ?? ""));
    assert.equal(comments.length, 0);

    await assert.rejects(access(path("a")));
    await access(path("b"));
    await assert.rejects(access(path("c")));
    const [kept] = await db.select().from(uploads).where(eq(uploads.gameId, theirs));
    assert.equal(kept?.userId, other);
  });

  test("la única persona que administra no puede borrar su cuenta", async () => {
    const db = getDb();
    const before = await db.select({ id: users.id }).from(users).where(eq(users.role, "ADMIN"));
    assert.equal(before.length, 0, "la base de pruebas no debe tener administradores");
    await db.update(users).set({ role: "ADMIN" }).where(eq(users.id, ids.other));
    assert.equal(await account.deleteAccount(ids.other), false);
    await db.update(users).set({ role: "ADMIN" }).where(eq(users.id, ids.third));
    assert.equal(await account.deleteAccount(ids.other), true);
  });
});
