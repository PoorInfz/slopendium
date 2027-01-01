import type { Metadata } from "next";
import { type GameDraft, GameForm } from "@/components/submit/game-form";
import { type CurrentUser, requireUser } from "@/lib/auth/session";
import { getEnv } from "@/lib/env";
import { codeIn, excerpt } from "@/lib/excerpt";
import { getDictionary } from "@/lib/i18n";
import { MAX_SUMMARY } from "@/lib/validation/game";
import { findEditableProposal } from "@/server/proposal-links";
import { getRemixOptions } from "@/server/proposal-queries";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).submit.metaTitle };
}

const EMPTY: GameDraft = {
  title: "",
  summary: "",
  descriptionMd: "",
  genre: [],
  tags: [],
  platforms: [],
  status: "",
  engine: "",
  repoUrl: "",
  licenseCode: "",
  licenseAssets: "",
  thumbnailUrl: "",
  galleryUrls: [],
  trailerUrl: "",
  creatorX: "",
  demoUrl: "",
  steamUrl: "",
  downloadUrl: "",
  websiteUrl: "",
  socialLinks: {},
  vibeStack: [],
  vibeLogMd: "",
  seedPrompt: "",
  remixOfProposalId: "",
  crypto: "",
  cryptoNetwork: "",
  cryptoToken: "",
  cryptoPurpose: "",
  cryptoRealValue: true,
  cryptoFlags: [],
  cryptoContractUrl: "",
  cryptoAuditUrl: "",
  seekingContributors: false,
  contributionRoles: [],
  issuesUrl: "",
  contributingUrl: "",
  localSetupMd: "",
};

// The proposal being moved to the catalogue: your own, and still without a game.
async function getSource(slug: string, user: CurrentUser) {
  const proposal = await findEditableProposal(slug, user);
  return proposal && !proposal.linkedGameId ? proposal : null;
}

// What was already written in the proposal doesn't have to be written again.
async function fromProposal(proposal: NonNullable<Awaited<ReturnType<typeof getSource>>>): Promise<Partial<GameDraft>> {
  const { proposal: text } = await getDictionary();
  return {
    title: proposal.title,
    summary: proposal.pitch.length <= MAX_SUMMARY ? proposal.pitch : excerpt(proposal.pitch, MAX_SUMMARY - 1),
    descriptionMd: [
      `## ${text.coreLoop}\n\n${proposal.gddCoreLoopMd}`,
      `## ${text.mechanics}\n\n${proposal.gddMechanicsMd}`,
    ].join("\n\n"),
    genre: proposal.genre,
    repoUrl: proposal.repoUrl ?? "",
    demoUrl: proposal.prototypeUrl ?? "",
    socialLinks: proposal.socialLinks.discord ? { discord: proposal.socialLinks.discord } : {},
    seedPrompt: proposal.seedPromptsMd ? codeIn(proposal.seedPromptsMd).slice(0, 10_000) : "",
  };
}

export default async function SubmitPage({ searchParams }: PageProps<"/submit">) {
  const { submit } = await getDictionary();
  const { remix, from } = await searchParams;
  const query = new URLSearchParams();
  if (typeof from === "string") query.set("from", from);
  else if (typeof remix === "string") query.set("remix", remix);
  const user = await requireUser(query.size > 0 ? `/submit?${query}` : "/submit");
  const proposals = await getRemixOptions();
  const source = typeof from === "string" ? await getSource(from, user) : null;
  const initial: GameDraft = {
    ...EMPTY,
    creatorX: user.xHandle ? `@${user.xHandle}` : "",
    remixOfProposalId: proposals.find(({ slug }) => slug === remix)?.id ?? "",
    ...(source && (await fromProposal(source))),
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <h1 className="heading text-5xl font-extrabold sm:text-6xl">{submit.title}</h1>
      <p className="mt-3 mb-10 max-w-prose text-lg text-muted">{submit.intro}</p>
      <GameForm
        slug={null}
        initial={initial}
        proposals={proposals}
        author={user.username}
        app={getEnv().APP_NAME}
        fromProposal={source?.slug}
      />
    </div>
  );
}
