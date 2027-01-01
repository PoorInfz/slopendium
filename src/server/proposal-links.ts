import "server-only";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { aiProposals, games } from "@/db/schema";
import type { Transaction } from "./action-kit";

export async function findEditableProposal(slug: string, user: { id: string; role: string }) {
  const [proposal] = await getDb().select().from(aiProposals).where(eq(aiProposals.slug, slug));
  return proposal && (proposal.authorId === user.id || user.role === "ADMIN") ? proposal : null;
}

// A link in both directions. Both columns are unique, so a proposal can only lead to one
// official game even if it's submitted twice at once.
export async function linkProposal(tx: Transaction, proposalId: string, gameId: string): Promise<void> {
  await tx.update(games).set({ sourceProposalId: proposalId }).where(eq(games.id, gameId));
  await tx
    .update(aiProposals)
    .set({ linkedGameId: gameId, status: "RELEASED", updatedAt: new Date() })
    .where(eq(aiProposals.id, proposalId));
}
