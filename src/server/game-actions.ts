"use server";

import { randomInt } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { getDb } from "@/db";
import { aiProposals, games, uploads } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { uniqueViolation } from "@/lib/db-errors";
import { getEnv } from "@/lib/env";
import { format } from "@/lib/format";
import { getDictionary } from "@/lib/i18n";
import { rateLimit } from "@/lib/rate-limit";
import { type FieldErrors, type SaveResult, toFieldErrors } from "@/lib/validation/form";
import { type GameData, type GameInput, gameSchema, slugify } from "@/lib/validation/game";
import { findEditableProposal, linkProposal } from "./proposal-links";
import { getRepoStats } from "./repo-stats";
import { ownsUploads, removeUploads } from "./uploads";

const imagesOf = (game: { thumbnailUrl: string; galleryUrls: string[] }) => [game.thumbnailUrl, ...game.galleryUrls];

async function findEditableGame(slug: string, user: { id: string; role: string }) {
  const [game] = await getDb().select().from(games).where(eq(games.slug, slug));
  return game && (game.authorId === user.id || user.role === "ADMIN") ? game : null;
}

type EditableGame = NonNullable<Awaited<ReturnType<typeof findEditableGame>>>;

// Checks what the schema can't know: that the images are theirs and the proposal is
// visible.
async function checkReferences(data: GameData, userId: string, current: EditableGame | null): Promise<FieldErrors> {
  const known = new Set(current ? imagesOf(current) : []);
  const isAllowed = (urls: string[]) =>
    ownsUploads(
      urls.filter((url) => !known.has(url)),
      userId,
      current?.id ?? null,
    );
  const errors: FieldErrors = {};
  if (!(await isAllowed([data.thumbnailUrl]))) errors.thumbnailUrl = "imageRequired";
  if (!(await isAllowed(data.galleryUrls))) errors.galleryUrls = "imageBroken";

  if (data.remixOfProposalId && data.remixOfProposalId !== current?.remixOfProposalId) {
    const [proposal] = await getDb()
      .select({ id: aiProposals.id })
      .from(aiProposals)
      .where(and(eq(aiProposals.id, data.remixOfProposalId), eq(aiProposals.moderationStatus, "PUBLISHED")));
    if (!proposal) errors.remixOfProposalId = "chooseOne";
  }
  return errors;
}

const claimUploads = (gameId: string, urls: string[]) => ({
  set: { gameId },
  where: and(inArray(uploads.url, urls), isNull(uploads.gameId)),
});

async function insertGame(data: GameData, authorId: string, proposalId: string | null): Promise<string> {
  const base = slugify(data.title);
  const moderationStatus = getEnv().MODERATION_MODE === "manual" ? "PENDING" : "PUBLISHED";
  const candidates = [base, ...Array.from({ length: 5 }, () => `${base}-${randomInt(100, 99999)}`)];

  for (const slug of candidates) {
    try {
      return await getDb().transaction(async (tx) => {
        const [created] = await tx
          .insert(games)
          .values({ ...data, slug, authorId, moderationStatus, sourceProposalId: proposalId })
          .returning({ id: games.id });
        if (!created) throw new Error("The insert didn't return a game");
        const claim = claimUploads(created.id, imagesOf(data));
        await tx.update(uploads).set(claim.set).where(claim.where);
        if (proposalId) await linkProposal(tx, proposalId, created.id);
        return slug;
      });
    } catch (error) {
      if (uniqueViolation(error) !== "games_slug_unique") throw error;
    }
  }
  throw new Error(`No free address found for "${base}"`);
}

// fromProposal: the proposal from The Lab that becomes this game.
export async function saveGameAction(
  slug: string | null,
  input: GameInput,
  fromProposal?: string,
): Promise<SaveResult> {
  const { errors } = await getDictionary();
  const user = await getCurrentUser();
  if (!user) return { message: errors.sessionExpired };

  const parsed = gameSchema.safeParse(input);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  const data = parsed.data;

  const current = slug ? await findEditableGame(slug, user) : null;
  if (slug && !current) return { message: errors.forbidden };

  const limit = await rateLimit(`${current ? "edit" : "publish"}-game:${user.id}`, current ? 60 : 10, 60);
  if (!limit.allowed) return { message: format(errors.rateLimited, { minutes: limit.retryAfterMinutes }) };

  const referenceErrors = await checkReferences(data, user.id, current);
  if (Object.keys(referenceErrors).length > 0) return { fieldErrors: referenceErrors };

  if (!current) {
    const proposal = fromProposal ? await findEditableProposal(fromProposal, user) : null;
    if (fromProposal && !proposal) return { message: errors.forbidden };
    if (proposal?.linkedGameId) return { message: errors.proposalLinked };
    const created = await insertGame(data, user.id, proposal?.id ?? null);
    // First read of the repository, without keeping whoever publishes it waiting.
    after(() => getRepoStats(data.repoUrl));
    redirect(`/games/${created}`);
  }

  // Saving without changes doesn't count as updating: otherwise that would be enough to climb
  // the updated ranking.
  const hasChanged = Object.entries(data).some(
    ([name, value]) => !isDeepStrictEqual(value, current[name as keyof GameData]),
  );
  await getDb().transaction(async (tx) => {
    await tx
      .update(games)
      .set({ ...data, updatedAt: hasChanged ? new Date() : current.updatedAt })
      .where(eq(games.id, current.id));
    const claim = claimUploads(current.id, imagesOf(data));
    await tx.update(uploads).set(claim.set).where(claim.where);
  });
  const kept = new Set(imagesOf(data));
  await removeUploads(imagesOf(current).filter((url) => !kept.has(url)));
  redirect(`/games/${current.slug}`);
}

export async function deleteGameAction(slug: string): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const game = await findEditableGame(slug, user);
  if (!game) throw new Error("You don't have permission to delete this game");
  if (!(await rateLimit(`delete:${user.id}`, 30, 60)).allowed) throw new Error("Too many deletions in a row");

  await getDb().transaction(async (tx) => {
    // Its proposal no longer appears as published in the catalogue.
    await tx
      .update(aiProposals)
      .set({ status: "IN_DEVELOPMENT" })
      .where(and(eq(aiProposals.linkedGameId, game.id), eq(aiProposals.status, "RELEASED")));
    await tx.delete(games).where(eq(games.id, game.id));
  });
  await removeUploads(imagesOf(game));
  redirect("/games");
}
