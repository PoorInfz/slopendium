import "server-only";
import { and, arrayContains, count, desc, eq, inArray, isNull, type SQL, sql } from "drizzle-orm";
import { cache } from "react";
import { getDb } from "@/db";
import {
  aiProposalCollaborators,
  aiProposalComments,
  aiProposals,
  aiProposalVotes,
  games,
  type proposalCommentCategory,
  users,
} from "@/db/schema";
import type { CurrentUser } from "@/lib/auth/session";
import type { LabFilters, LabView } from "@/lib/validation/proposal";
import { buildThreads, COMMUNITY_PAGE_SIZE, paginate, type ThreadEntryData } from "./threads";

const published = eq(aiProposals.moderationStatus, "PUBLISHED");

// Votes from the last 14 days. This is what "Trending" is based on.
const recentVotes = sql`(
  select count(*) from ai_proposal_votes v
  where v.proposal_id = "ai_proposals"."id" and v.created_at > now() - interval '14 days'
)`;

const cardColumns = {
  id: aiProposals.id,
  slug: aiProposals.slug,
  title: aiProposals.title,
  pitch: aiProposals.pitch,
  genre: aiProposals.genre,
  aiFocus: aiProposals.aiFocus,
  status: aiProposals.status,
  upvotesCount: aiProposals.upvotesCount,
  author: users.username,
  authorX: users.xHandle,
  commentsCount: sql<number>`(
    select count(*) from ai_proposal_comments c
    where c.proposal_id = "ai_proposals"."id" and c.deleted_at is null and not c.is_hidden
  )`.mapWith(Number),
  teamCount: sql<number>`(
    select count(*) from ai_proposal_collaborators m where m.proposal_id = "ai_proposals"."id"
  )`.mapWith(Number),
};

const selectCards = () =>
  getDb().select(cardColumns).from(aiProposals).innerJoin(users, eq(users.id, aiProposals.authorId)).$dynamic();

export type ProposalCardData = Awaited<ReturnType<typeof selectCards>>[number];

const byVotes = [desc(aiProposals.upvotesCount), desc(aiProposals.createdAt)];
const byTrend = [desc(recentVotes), ...byVotes];
const ORDER: Record<LabView, SQL[]> = {
  trending: byTrend,
  votes: byVotes,
  team: byTrend,
  recent: [desc(aiProposals.createdAt)],
};
const PAGE_SIZE = 12;

export const getTrendingProposals = () =>
  selectCards()
    .where(published)
    .orderBy(...byTrend)
    .limit(3);

export const getProposalsBy = (authorId: string) =>
  selectCards()
    .where(and(published, eq(aiProposals.authorId, authorId)))
    .orderBy(desc(aiProposals.createdAt));

export async function searchProposals(filters: LabFilters) {
  const where = and(
    published,
    filters.view === "team" ? eq(aiProposals.status, "SEEKING_TEAM") : undefined,
    filters.focus && arrayContains(aiProposals.aiFocus, [filters.focus]),
    filters.genre && arrayContains(aiProposals.genre, [filters.genre]),
  );
  const [summary] = await getDb().select({ total: count() }).from(aiProposals).where(where);
  const { page, pages, offset } = paginate(summary?.total ?? 0, filters.page, PAGE_SIZE);
  const proposals = await selectCards()
    .where(where)
    .orderBy(...ORDER[filters.view], aiProposals.id)
    .limit(PAGE_SIZE)
    .offset(offset);
  return { proposals, page, pages };
}

// Includes hidden ones: the caller decides who can see them with canViewProposal().
export const getProposal = cache(async (slug: string) => {
  const [row] = await getDb()
    .select({ proposal: aiProposals, author: users.username, authorX: users.xHandle })
    .from(aiProposals)
    .innerJoin(users, eq(users.id, aiProposals.authorId))
    .where(eq(aiProposals.slug, slug));
  return row ? { ...row.proposal, author: row.author, authorX: row.authorX } : null;
});

export type Proposal = NonNullable<Awaited<ReturnType<typeof getProposal>>>;

export async function getPublishedProposal(slug: string): Promise<Proposal | null> {
  const proposal = await getProposal(slug);
  return proposal?.moderationStatus === "PUBLISHED" ? proposal : null;
}

type Viewer = Pick<CurrentUser, "id" | "role"> | null;
export const canEditProposal = (proposal: Pick<Proposal, "authorId">, viewer: Viewer) =>
  viewer !== null && (viewer.id === proposal.authorId || viewer.role === "ADMIN");
export const canViewProposal = (proposal: Pick<Proposal, "authorId" | "moderationStatus">, viewer: Viewer) =>
  proposal.moderationStatus === "PUBLISHED" || canEditProposal(proposal, viewer);

type ProposalLinks = { id: string; remixOfGameId: string | null; linkedGameId: string | null };

export async function getProposalConnections(proposal: ProposalLinks) {
  const find = async (condition: ReturnType<typeof eq>) =>
    getDb()
      .select({ slug: games.slug, title: games.title })
      .from(games)
      .where(and(eq(games.moderationStatus, "PUBLISHED"), condition))
      .orderBy(desc(games.createdAt));
  const [[remixOf], [released], remixes] = await Promise.all([
    proposal.remixOfGameId ? find(eq(games.id, proposal.remixOfGameId)) : [],
    proposal.linkedGameId ? find(eq(games.id, proposal.linkedGameId)) : [],
    find(eq(games.remixOfProposalId, proposal.id)),
  ]);
  return { remixOf, released, remixes };
}

export function getRemixOptions() {
  return getDb()
    .select({ id: aiProposals.id, slug: aiProposals.slug, title: aiProposals.title })
    .from(aiProposals)
    .where(published)
    .orderBy(desc(aiProposals.createdAt))
    .limit(200);
}

export function getRemixableGames() {
  return getDb()
    .select({ id: games.id, slug: games.slug, title: games.title })
    .from(games)
    .where(eq(games.moderationStatus, "PUBLISHED"))
    .orderBy(games.title)
    .limit(500);
}

export function getLinkableGames(user: CurrentUser) {
  return getDb()
    .select({ slug: games.slug, title: games.title })
    .from(games)
    .where(and(eq(games.authorId, user.id), isNull(games.sourceProposalId)))
    .orderBy(games.title);
}

export async function hasVoted(proposalId: string, userId: string | undefined): Promise<boolean> {
  if (!userId) return false;
  const [vote] = await getDb()
    .select({ userId: aiProposalVotes.userId })
    .from(aiProposalVotes)
    .where(and(eq(aiProposalVotes.proposalId, proposalId), eq(aiProposalVotes.userId, userId)));
  return Boolean(vote);
}

export function getTeam(proposalId: string) {
  return getDb()
    .select({
      userId: aiProposalCollaborators.userId,
      role: aiProposalCollaborators.role,
      note: aiProposalCollaborators.note,
      createdAt: aiProposalCollaborators.createdAt,
      author: users.username,
      authorX: users.xHandle,
    })
    .from(aiProposalCollaborators)
    .innerJoin(users, eq(users.id, aiProposalCollaborators.userId))
    .where(eq(aiProposalCollaborators.proposalId, proposalId))
    .orderBy(aiProposalCollaborators.createdAt);
}

type Category = (typeof proposalCommentCategory.enumValues)[number];
type CommentRow = ThreadEntryData & { category: Category };
const isVisible = and(isNull(aiProposalComments.deletedAt), eq(aiProposalComments.isHidden, false));

export async function countComments(proposalId: string): Promise<number> {
  const [row] = await getDb()
    .select({ total: count() })
    .from(aiProposalComments)
    .where(and(eq(aiProposalComments.proposalId, proposalId), isVisible));
  return row?.total ?? 0;
}

export async function getComments(
  proposalId: string,
  { category, page: requestedPage }: { category?: Category; page: number },
) {
  const db = getDb();
  const roots = and(
    eq(aiProposalComments.proposalId, proposalId),
    isNull(aiProposalComments.parentId),
    category && eq(aiProposalComments.category, category),
    sql`(${isVisible} or exists (
      select 1 from ai_proposal_comments reply
      where reply.parent_id = ${aiProposalComments.id} and reply.deleted_at is null and not reply.is_hidden
    ))`,
  );
  const [summary] = await db.select({ total: count() }).from(aiProposalComments).where(roots);
  const { page, pages, offset } = paginate(summary?.total ?? 0, requestedPage);
  const rootRows = await db
    .select({ id: aiProposalComments.id })
    .from(aiProposalComments)
    .where(roots)
    .orderBy(desc(aiProposalComments.createdAt), aiProposalComments.id)
    .limit(COMMUNITY_PAGE_SIZE)
    .offset(offset);
  const rootIds = rootRows.map(({ id }) => id);
  if (rootIds.length === 0) return { threads: [], page, pages };

  const threadIds = await db.execute<{ id: string }>(sql`
    with recursive thread as (
      select id from ai_proposal_comments where ${inArray(sql`id`, rootIds)}
      union all
      select reply.id from ai_proposal_comments reply join thread on reply.parent_id = thread.id
    ) select id from thread`);
  const rows: CommentRow[] = await db
    .select({
      id: aiProposalComments.id,
      parentId: aiProposalComments.parentId,
      authorId: aiProposalComments.authorId,
      author: sql<string>`coalesce(${users.username}, '')`,
      authorX: users.xHandle,
      category: aiProposalComments.category,
      bodyMd: sql<string | null>`case when ${isVisible} then ${aiProposalComments.bodyMd} end`,
      createdAt: aiProposalComments.createdAt,
      isEdited: sql<boolean>`${aiProposalComments.updatedAt} > ${aiProposalComments.createdAt} + interval '1 minute'`,
    })
    .from(aiProposalComments)
    .leftJoin(users, eq(users.id, aiProposalComments.authorId))
    .where(
      inArray(
        aiProposalComments.id,
        threadIds.map(({ id }) => id),
      ),
    )
    .orderBy(aiProposalComments.createdAt);
  return { threads: buildThreads(rows, rootIds), page, pages };
}
