"use server";

import { randomInt } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { aiProposalCollaborators, aiProposalComments, aiProposals, aiProposalVotes, games } from "@/db/schema";
import { type CurrentUser, getCurrentUser } from "@/lib/auth/session";
import { uniqueViolation } from "@/lib/db-errors";
import { format } from "@/lib/format";
import { getDictionary } from "@/lib/i18n";
import { rateLimit } from "@/lib/rate-limit";
import { messageSchema } from "@/lib/validation/community";
import { type FieldErrors, type SaveResult, toFieldErrors } from "@/lib/validation/form";
import { slugify } from "@/lib/validation/game";
import { joinSchema, newCommentSchema, type ProposalInput, proposalSchema } from "@/lib/validation/proposal";
import { type ActionResult, failure, invalid, type Limit, withUser } from "./action-kit";
import { findEditableProposal, linkProposal } from "./proposal-links";
import { getPublishedProposal, type Proposal } from "./proposal-queries";

async function onProposal(
  slug: string,
  limit: Limit,
  action: (proposal: Proposal, user: CurrentUser) => Promise<ActionResult | void>,
): Promise<ActionResult> {
  return withUser(limit, async (user) => {
    const proposal = await getPublishedProposal(z.string().parse(slug));
    if (!proposal) return failure("forbidden");
    const result = await action(proposal, user);
    revalidatePath(`/ai-lab/${proposal.slug}`);
    return result;
  });
}

// --- Publicar y editar -----------------------------------------------------

// /ai-lab/new es el formulario: ninguna propuesta puede ocupar esa dirección.
const RESERVED_SLUGS = new Set(["new"]);

export async function saveProposalAction(slug: string | null, input: ProposalInput): Promise<SaveResult> {
  const { errors } = await getDictionary();
  const user = await getCurrentUser();
  if (!user) return { message: errors.sessionExpired };

  const parsed = proposalSchema.safeParse(input);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  const { discordUrl, ...data } = parsed.data;

  const current = slug ? await findEditableProposal(slug, user) : null;
  if (slug && !current) return { message: errors.forbidden };

  const fieldErrors: FieldErrors = {};
  // "Publicada en catálogo" lo decide el enlace con un juego, no el formulario.
  if ((data.status === "RELEASED") !== Boolean(current?.linkedGameId)) fieldErrors.status = "releasedOnly";
  if (data.remixOfGameId && data.remixOfGameId !== current?.remixOfGameId) {
    const [game] = await getDb()
      .select({ id: games.id })
      .from(games)
      .where(and(eq(games.id, data.remixOfGameId), eq(games.moderationStatus, "PUBLISHED")));
    if (!game) fieldErrors.remixOfGameId = "chooseOne";
  }
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  const limit = await rateLimit(`${current ? "edit" : "publish"}-proposal:${user.id}`, current ? 60 : 10, 60);
  if (!limit.allowed) return { message: format(errors.rateLimited, { minutes: limit.retryAfterMinutes }) };

  // Un valor undefined no llega a guardarse: así se quita el enlace.
  const values = { ...data, socialLinks: { ...current?.socialLinks, discord: discordUrl ?? undefined } };

  if (current) {
    await getDb()
      .update(aiProposals)
      .set({ ...values, updatedAt: new Date() })
      .where(eq(aiProposals.id, current.id));
    redirect(`/ai-lab/${current.slug}`);
  }
  redirect(`/ai-lab/${await insertProposal(values, user.id)}`);
}

async function insertProposal(
  values: Omit<typeof aiProposals.$inferInsert, "slug" | "authorId">,
  authorId: string,
): Promise<string> {
  const base = slugify(values.title, "idea");
  const candidates = [base, ...Array.from({ length: 5 }, () => `${base}-${randomInt(100, 99999)}`)];
  for (const slug of candidates.filter((candidate) => !RESERVED_SLUGS.has(candidate))) {
    try {
      await getDb()
        .insert(aiProposals)
        .values({ ...values, slug, authorId });
      return slug;
    } catch (error) {
      if (uniqueViolation(error) !== "ai_proposals_slug_unique") throw error;
    }
  }
  throw new Error(`No se encontró una dirección libre para "${base}"`);
}

export async function deleteProposalAction(slug: string): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const proposal = await findEditableProposal(slug, user);
  if (!proposal) throw new Error("No tienes permiso para borrar esta propuesta");
  if (!(await rateLimit(`delete:${user.id}`, 30, 60)).allowed) throw new Error("Demasiados borrados seguidos");
  await getDb().delete(aiProposals).where(eq(aiProposals.id, proposal.id));
  redirect("/ai-lab");
}

// --- Votos -----------------------------------------------------------------

export async function toggleProposalVoteAction(slug: string): Promise<ActionResult> {
  return onProposal(slug, { name: "vote", perHour: 200 }, (proposal, user) =>
    getDb().transaction(async (tx) => {
      // Pone en cola los votos simultáneos para que el recuento sea exacto.
      await tx.select({ id: aiProposals.id }).from(aiProposals).where(eq(aiProposals.id, proposal.id)).for("update");
      const mine = and(eq(aiProposalVotes.proposalId, proposal.id), eq(aiProposalVotes.userId, user.id));
      const removed = await tx.delete(aiProposalVotes).where(mine).returning({ id: aiProposalVotes.proposalId });
      if (removed.length === 0) await tx.insert(aiProposalVotes).values({ proposalId: proposal.id, userId: user.id });
      await tx
        .update(aiProposals)
        .set({
          upvotesCount: sql`(select count(*) from ${aiProposalVotes} where ${aiProposalVotes.proposalId} = ${proposal.id})`,
        })
        .where(eq(aiProposals.id, proposal.id));
    }),
  );
}

// --- Aportaciones ----------------------------------------------------------

async function findComment(proposalId: string, id: string) {
  const [comment] = await getDb()
    .select()
    .from(aiProposalComments)
    .where(and(eq(aiProposalComments.id, z.uuid().parse(id)), eq(aiProposalComments.proposalId, proposalId)));
  return comment && !comment.deletedAt && !comment.isHidden ? comment : null;
}

export async function postCommentAction(slug: string, category: string, body: string): Promise<ActionResult> {
  const parsed = newCommentSchema.safeParse({ category, bodyMd: body });
  if (!parsed.success) return invalid(parsed.error);
  return onProposal(slug, { name: "feedback", perHour: 30 }, async (proposal, user) => {
    await getDb()
      .insert(aiProposalComments)
      .values({ ...parsed.data, proposalId: proposal.id, authorId: user.id });
  });
}

export async function replyCommentAction(slug: string, parentId: string, body: string): Promise<ActionResult> {
  const parsed = messageSchema.safeParse(body);
  if (!parsed.success) return invalid(parsed.error);
  return onProposal(slug, { name: "feedback", perHour: 30 }, async (proposal, user) => {
    const parent = await findComment(proposal.id, parentId);
    if (!parent) return failure("commentGone");
    const { category } = parent;
    await getDb()
      .insert(aiProposalComments)
      .values({ proposalId: proposal.id, authorId: user.id, parentId, category, bodyMd: parsed.data });
  });
}

export async function editCommentAction(slug: string, id: string, body: string): Promise<ActionResult> {
  const parsed = messageSchema.safeParse(body);
  if (!parsed.success) return invalid(parsed.error);
  return onProposal(slug, { name: "feedback", perHour: 30 }, async (proposal, user) => {
    const comment = await findComment(proposal.id, id);
    if (comment?.authorId !== user.id) return failure("forbidden");
    await getDb()
      .update(aiProposalComments)
      .set({ bodyMd: parsed.data, updatedAt: new Date() })
      .where(eq(aiProposalComments.id, id));
  });
}

// Igual que en el feedback: con respuestas se vacía y sin ellas se borra.
export async function deleteCommentAction(slug: string, id: string): Promise<ActionResult> {
  return onProposal(slug, { name: "feedback", perHour: 60 }, async (proposal, user) => {
    const comment = await findComment(proposal.id, id);
    if (!comment || (comment.authorId !== user.id && user.role !== "ADMIN")) return failure("forbidden");
    await getDb().transaction(async (tx) => {
      const target = eq(aiProposalComments.id, id);
      await tx.select({ id: aiProposalComments.id }).from(aiProposalComments).where(target).for("update");
      const [reply] = await tx
        .select({ id: aiProposalComments.id })
        .from(aiProposalComments)
        .where(eq(aiProposalComments.parentId, id))
        .limit(1);
      if (reply) await tx.update(aiProposalComments).set({ bodyMd: "", deletedAt: new Date() }).where(target);
      else await tx.delete(aiProposalComments).where(target);
    });
  });
}

// --- Equipo ----------------------------------------------------------------

export async function joinTeamAction(slug: string, role: string, note: string): Promise<ActionResult> {
  const parsed = joinSchema.safeParse({ role, note });
  if (!parsed.success) return invalid(parsed.error);
  return onProposal(slug, { name: "join-team", perHour: 30 }, async (proposal, user) => {
    if (proposal.authorId === user.id) return failure("ownTeam");
    await getDb()
      .insert(aiProposalCollaborators)
      .values({ ...parsed.data, proposalId: proposal.id, userId: user.id })
      .onConflictDoUpdate({
        target: [aiProposalCollaborators.proposalId, aiProposalCollaborators.userId],
        set: parsed.data,
      });
  });
}

// Cada persona puede salir; quien publicó la idea puede quitar a cualquiera.
export async function leaveTeamAction(slug: string, userId: string): Promise<ActionResult> {
  return onProposal(slug, { name: "join-team", perHour: 60 }, async (proposal, user) => {
    if (user.id !== userId && user.id !== proposal.authorId && user.role !== "ADMIN") return failure("forbidden");
    await getDb()
      .delete(aiProposalCollaborators)
      .where(
        and(
          eq(aiProposalCollaborators.proposalId, proposal.id),
          eq(aiProposalCollaborators.userId, z.uuid().parse(userId)),
        ),
      );
  });
}

// --- Paso al catálogo ------------------------------------------------------

export async function linkGameAction(slug: string, gameSlug: string): Promise<ActionResult> {
  return onProposal(slug, { name: "link-game", perHour: 30 }, async (_proposal, user) => {
    const proposal = await findEditableProposal(slug, user);
    if (!proposal) return failure("forbidden");
    if (proposal.linkedGameId) return failure("proposalLinked");
    const [game] = await getDb().select().from(games).where(eq(games.slug, gameSlug));
    if (!game || (game.authorId !== user.id && user.role !== "ADMIN")) return failure("forbidden");
    if (game.sourceProposalId) return failure("gameLinked");
    await getDb().transaction((tx) => linkProposal(tx, proposal.id, game.id));
  });
}

export async function unlinkGameAction(slug: string): Promise<ActionResult> {
  return onProposal(slug, { name: "link-game", perHour: 30 }, async (_proposal, user) => {
    const proposal = await findEditableProposal(slug, user);
    if (!proposal?.linkedGameId) return failure("forbidden");
    await getDb().transaction(async (tx) => {
      await tx.update(games).set({ sourceProposalId: null }).where(eq(games.sourceProposalId, proposal.id));
      await tx
        .update(aiProposals)
        .set({ linkedGameId: null, status: "IN_DEVELOPMENT" })
        .where(eq(aiProposals.id, proposal.id));
    });
  });
}
