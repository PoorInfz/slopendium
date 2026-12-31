import { useDictionary } from "#dictionary";
import { ChevronUp, MessageSquare, Users } from "lucide-react";
import Link from "next/link";
import { PadGlyph } from "@/components/brand/logo";
import { CreatorLink } from "@/components/game/creator-link";
import { Plate } from "@/components/ui/plate";
import { format } from "@/lib/format";
import type { ProposalCardData } from "@/server/proposal-queries";
import { Cassette } from "./cassette";

export function RemixButton({ slug, title }: { slug: string; title: string }) {
  const { card } = useDictionary();
  return (
    <Link href={`/submit?remix=${slug}`} aria-label={format(card.remixOf, { title })} className="btn btn-lab">
      <PadGlyph id="rec" className="size-3.5" />
      {card.remix}
    </Link>
  );
}

function ProposalItem({ proposal }: { proposal: ProposalCardData }) {
  const { card, lab, aiFocus, proposalStatus } = useDictionary();
  const votes = proposal.upvotesCount === 1 ? card.vote : format(card.votes, { count: proposal.upvotesCount });
  const comments = proposal.commentsCount === 1 ? lab.comment : format(lab.comments, { count: proposal.commentsCount });
  const activity = [
    { value: proposal.commentsCount, label: comments, Icon: MessageSquare },
    { value: proposal.teamCount, label: format(lab.team, { count: proposal.teamCount }), Icon: Users },
  ].filter((item) => item.value > 0);

  return (
    <Plate className="grid gap-x-8 gap-y-5 p-6 md:grid-cols-[15rem_1fr_auto] md:items-center">
      <Link href={`/ai-lab/${proposal.slug}`} tabIndex={-1} aria-hidden className="tape-link w-full max-w-72">
        <Cassette proposal={proposal} />
      </Link>
      <div className="min-w-0">
        <h3 className="font-display text-2xl leading-tight font-bold">
          <Link href={`/ai-lab/${proposal.slug}`} className="underline-offset-4 hover:underline">
            {proposal.title}
          </Link>
        </h3>
        <p className="mt-1.5 max-w-prose">{proposal.pitch}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-5 text-sm">
          <CreatorLink handle={proposal.authorX} author={proposal.author} />
          <span className="font-semibold text-lab-ink">{proposalStatus[proposal.status]}</span>
          {activity.map(({ label, Icon }) => (
            <span key={label} className="flex items-center gap-1.5 text-muted">
              <Icon aria-hidden size={14} />
              {label}
            </span>
          ))}
        </div>
        <p className="mt-0.5 text-sm text-muted">{proposal.aiFocus.map((focus) => aiFocus[focus]).join(", ")}</p>
      </div>
      <div className="flex flex-wrap items-center gap-4 md:flex-col md:items-stretch">
        <p className="screen screen-lab flex items-center justify-center gap-1.5 px-4 py-1.5">
          <ChevronUp aria-hidden size={20} strokeWidth={3} />
          <span aria-hidden className="font-mono text-xl font-bold">
            {proposal.upvotesCount}
          </span>
          <span className="sr-only">{votes}</span>
        </p>
        <RemixButton slug={proposal.slug} title={proposal.title} />
      </div>
    </Plate>
  );
}

export function ProposalList({ proposals, empty }: { proposals: ProposalCardData[]; empty: string }) {
  if (proposals.length === 0) return <p className="text-muted">{empty}</p>;
  return (
    <ul className="grid gap-5">
      {proposals.map((proposal) => (
        <li key={proposal.id}>
          <ProposalItem proposal={proposal} />
        </li>
      ))}
    </ul>
  );
}
