import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PadGlyph } from "@/components/brand/logo";
import { VoteButton } from "@/components/community/mark-buttons";
import { Signature } from "@/components/game/creator-link";
import { Cassette } from "@/components/lab/cassette";
import { CommentsTab } from "@/components/lab/comments-tab";
import { DesignTab } from "@/components/lab/design-tab";
import { RemixButton } from "@/components/lab/proposal-list";
import { LinkGameForm } from "@/components/lab/team-forms";
import { TeamTab } from "@/components/lab/team-tab";
import { ReportButton } from "@/components/moderation/report-button";
import { ActionButton } from "@/components/ui/action-button";
import { Plate } from "@/components/ui/plate";
import { type CurrentUser, getCurrentUser } from "@/lib/auth/session";
import { getEnv } from "@/lib/env";
import { getDictionary } from "@/lib/i18n";
import { parseProposalView, PROPOSAL_TABS, proposalUrl } from "@/lib/validation/proposal";
import { linkGameAction, toggleProposalVoteAction, unlinkGameAction } from "@/server/proposal-actions";
import {
  canEditProposal,
  canViewProposal,
  countComments,
  getLinkableGames,
  getProposalConnections,
  getProposal,
  getPublishedProposal,
  getTeam,
  hasVoted,
  type Proposal,
} from "@/server/proposal-queries";

export async function generateMetadata({ params }: PageProps<"/ai-lab/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const proposal = await getPublishedProposal(slug);
  if (!proposal) return { robots: { index: false } };
  const { APP_NAME, SITE_X } = getEnv();
  return {
    title: proposal.title,
    description: proposal.pitch,
    alternates: { canonical: `/ai-lab/${slug}` },
    openGraph: {
      title: proposal.title,
      description: proposal.pitch,
      url: `/ai-lab/${slug}`,
      siteName: APP_NAME,
    },
    twitter: {
      card: "summary_large_image",
      site: SITE_X && `@${SITE_X}`,
      title: proposal.title,
      description: proposal.pitch,
      creator: proposal.authorX ? `@${proposal.authorX}` : undefined,
    },
  };
}

const EXTERNAL = { rel: "noopener nofollow ugc" };

// Only for whoever posted the idea: move it to the catalogue once it can be played.
async function Graduate({ proposal, user }: { proposal: Proposal; user: CurrentUser }) {
  const { proposal: text } = await getDictionary();
  const games = await getLinkableGames(user);
  return (
    <Plate className="mt-12 p-7">
      <h2 className="text-2xl">{text.graduate}</h2>
      <p className="mt-2 mb-5 max-w-prose text-muted">{text.graduateIntro}</p>
      <Link href={`/submit?from=${proposal.slug}`} className="btn btn-play">
        <PadGlyph id="play" className="size-3.5" />
        {text.graduateNew}
      </Link>
      {games.length > 0 && (
        <div className="mt-7">
          <LinkGameForm games={games} link={linkGameAction.bind(null, proposal.slug)} />
        </div>
      )}
    </Plate>
  );
}

export default async function ProposalPage({ params, searchParams }: PageProps<"/ai-lab/[slug]">) {
  const { proposal: text, community, proposalStatus, genre, aiFocus, network } = await getDictionary();
  const { slug } = await params;
  const [proposal, viewer] = await Promise.all([getProposal(slug), getCurrentUser()]);
  if (!proposal || !canViewProposal(proposal, viewer)) notFound();

  const view = parseProposalView(await searchParams);
  const [{ remixOf, released, remixes }, voted, commentsTotal, team] = await Promise.all([
    getProposalConnections(proposal),
    hasVoted(proposal.id, viewer?.id),
    countComments(proposal.id),
    getTeam(proposal.id),
  ]);
  const canEdit = canEditProposal(proposal, viewer);
  const loginHref = viewer ? null : `/login?next=${encodeURIComponent(proposalUrl(slug, view))}`;
  const isMember = team.some((member) => member.userId === viewer?.id);
  const totals = { design: 0, comments: commentsTotal, team: team.length };
  const links = [
    { url: proposal.prototypeUrl, label: text.prototype },
    { url: proposal.repoUrl, label: text.repo },
    { url: proposal.boardUrl, label: text.board },
    { url: proposal.socialLinks.discord, label: network.discord },
  ].filter((link) => link.url);

  return (
    <article className="mx-auto max-w-5xl px-4 pt-10 sm:px-6">
      {proposal.moderationStatus !== "PUBLISHED" && (
        <p role="status" className="notice notice-alert mb-6">
          {text.hidden}
        </p>
      )}
      <header className="grid gap-x-12 gap-y-8 md:grid-cols-[1fr_22rem] md:items-center">
        <div className="min-w-0">
          <h1 className="text-5xl font-extrabold [overflow-wrap:anywhere] sm:text-6xl">{proposal.title}</h1>
          <p className="mt-4 text-xl">{proposal.pitch}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-5">
            <Signature handle={proposal.authorX} author={proposal.author} />
            <span className="flex items-center gap-2 font-semibold text-lab-ink">
              <span aria-hidden className="led led-busy" />
              {proposalStatus[proposal.status]}
            </span>
            <span className="text-muted">{proposal.genre.map((code) => genre[code]).join(", ")}</span>
          </div>
          <p className="mt-1 text-muted">{proposal.aiFocus.map((code) => aiFocus[code]).join(", ")}</p>
          {proposal.targetAudience && (
            <p className="mt-3">
              <span className="text-muted">{text.audience}:</span> {proposal.targetAudience}
            </p>
          )}
          {remixOf && (
            <p className="mt-3">
              {text.remixOf}{" "}
              <Link href={`/games/${remixOf.slug}`} className="link font-semibold">
                {remixOf.title}
              </Link>
            </p>
          )}
          {released && (
            <p className="mt-3 flex flex-wrap items-center gap-x-4">
              <span>
                {text.released}{" "}
                <Link href={`/games/${released.slug}`} className="link font-semibold">
                  {released.title}
                </Link>
              </span>
              {canEdit && <ActionButton action={unlinkGameAction.bind(null, slug)}>{text.unlink}</ActionButton>}
            </p>
          )}
        </div>
        <div className="tape-link max-w-md">
          <Cassette proposal={proposal} />
        </div>
      </header>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <VoteButton
          active={voted}
          count={proposal.upvotesCount}
          loginHref={loginHref}
          action={toggleProposalVoteAction.bind(null, slug)}
        />
        {viewer?.id !== proposal.authorId && (
          <Link href={proposalUrl(slug, { tab: "team" })} scroll={false} className="btn btn-crew">
            {isMember ? text.joined : text.join}
          </Link>
        )}
        <RemixButton slug={slug} title={proposal.title} />
        {canEdit && (
          <Link href={`/ai-lab/${slug}/edit`} className="btn">
            {text.edit}
          </Link>
        )}
        {links.map(({ url, label }) => (
          <a key={label} href={url ?? undefined} {...EXTERNAL} className="link px-2 py-1">
            {label}
          </a>
        ))}
        {viewer?.id !== proposal.authorId && (
          <ReportButton target={{ type: "PROPOSAL", id: proposal.id }} title={proposal.title} loginHref={loginHref} />
        )}
      </div>

      {canEdit && viewer && !proposal.linkedGameId && <Graduate proposal={proposal} user={viewer} />}

      <nav aria-label={community.tabsLabel} className="mt-12 mb-9 flex flex-wrap gap-2 sm:gap-3">
        {PROPOSAL_TABS.map((tab) => (
          <Link
            key={tab}
            href={proposalUrl(slug, { tab })}
            scroll={false}
            aria-current={view.tab === tab ? "page" : undefined}
            className="key key-tab"
          >
            <span aria-hidden className="led" />
            {text.tabs[tab]}
            {totals[tab] > 0 && <span className="font-mono text-sm text-muted">{totals[tab]}</span>}
          </Link>
        ))}
      </nav>
      {view.tab === "design" && <DesignTab proposal={proposal} remixes={remixes} />}
      {view.tab === "comments" && <CommentsTab proposal={proposal} viewer={viewer} view={view} />}
      {view.tab === "team" && <TeamTab proposal={proposal} viewer={viewer} />}
    </article>
  );
}
