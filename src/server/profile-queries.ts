import "server-only";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { cache } from "react";
import { getDb } from "@/db";
import {
  aiProposalCollaborators,
  aiProposalComments,
  aiProposals,
  gameFeedback,
  gameReviews,
  games,
  users,
} from "@/db/schema";
import { getGamesBy } from "./game-queries";
import { getProposalsBy } from "./proposal-queries";

const RECENT = 5;

export const getProfile = cache(async (username: string) => {
  const [user] = await getDb()
    .select({
      id: users.id,
      username: users.username,
      avatarUrl: users.avatarUrl,
      bio: users.bio,
      xHandle: users.xHandle,
      socialLinks: users.socialLinks,
      role: users.role,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(sql`lower(${users.username}) = ${username.toLowerCase()}`);
  return user ?? null;
});

export type Profile = NonNullable<Awaited<ReturnType<typeof getProfile>>>;

// Todo lo público de una persona. Solo cuenta lo que se puede ver en el sitio.
export async function getProfileActivity(userId: string) {
  const db = getDb();
  const gameIsPublic = eq(games.moderationStatus, "PUBLISHED");
  const proposalIsPublic = eq(aiProposals.moderationStatus, "PUBLISHED");

  const [published, proposals, teams, reviews, feedback, comments] = await Promise.all([
    getGamesBy(userId),
    getProposalsBy(userId),
    db
      .select({ slug: aiProposals.slug, title: aiProposals.title, role: aiProposalCollaborators.role })
      .from(aiProposalCollaborators)
      .innerJoin(aiProposals, eq(aiProposals.id, aiProposalCollaborators.proposalId))
      .where(and(eq(aiProposalCollaborators.userId, userId), proposalIsPublic))
      .orderBy(desc(aiProposalCollaborators.createdAt)),
    db
      .select({
        id: gameReviews.id,
        slug: games.slug,
        title: games.title,
        score: gameReviews.scoreOverall,
        body: gameReviews.bodyMd,
        at: gameReviews.updatedAt,
      })
      .from(gameReviews)
      .innerJoin(games, eq(games.id, gameReviews.gameId))
      .where(and(eq(gameReviews.userId, userId), eq(gameReviews.isHidden, false), gameIsPublic))
      .orderBy(desc(gameReviews.updatedAt))
      .limit(RECENT),
    db
      .select({
        id: gameFeedback.id,
        slug: games.slug,
        title: games.title,
        body: gameFeedback.bodyMd,
        at: gameFeedback.createdAt,
      })
      .from(gameFeedback)
      .innerJoin(games, eq(games.id, gameFeedback.gameId))
      .where(
        and(
          eq(gameFeedback.authorId, userId),
          eq(gameFeedback.isHidden, false),
          isNull(gameFeedback.deletedAt),
          gameIsPublic,
        ),
      )
      .orderBy(desc(gameFeedback.createdAt))
      .limit(RECENT),
    db
      .select({
        id: aiProposalComments.id,
        slug: aiProposals.slug,
        title: aiProposals.title,
        body: aiProposalComments.bodyMd,
        at: aiProposalComments.createdAt,
      })
      .from(aiProposalComments)
      .innerJoin(aiProposals, eq(aiProposals.id, aiProposalComments.proposalId))
      .where(
        and(
          eq(aiProposalComments.authorId, userId),
          eq(aiProposalComments.isHidden, false),
          isNull(aiProposalComments.deletedAt),
          proposalIsPublic,
        ),
      )
      .orderBy(desc(aiProposalComments.createdAt))
      .limit(RECENT),
  ]);

  // Feedback de juegos y aportaciones de The Lab, en una sola lista.
  const messages = [
    ...feedback.map((entry) => ({ ...entry, href: `/games/${entry.slug}?tab=feedback` })),
    ...comments.map((entry) => ({ ...entry, href: `/ai-lab/${entry.slug}?tab=comments` })),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, RECENT);

  const total = (values: number[]) => values.reduce((sum, value) => sum + value, 0);
  return {
    games: published,
    proposals,
    teams,
    reviews,
    messages,
    plays: total(published.map((game) => game.playsCount)),
    votes: total([...published, ...proposals].map((entry) => entry.upvotesCount)),
  };
}

export type ProfileActivity = Awaited<ReturnType<typeof getProfileActivity>>;
