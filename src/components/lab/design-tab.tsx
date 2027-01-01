import { useDictionary } from "#dictionary";
import Link from "next/link";
import { CopyButton } from "@/components/ui/copy-button";
import { Markdown } from "@/components/ui/markdown";
import { Panel } from "@/components/ui/panel";
import { Plate } from "@/components/ui/plate";
import { codeIn } from "@/lib/excerpt";
import type { getProposalConnections, Proposal } from "@/server/proposal-queries";

type DesignTabProps = { proposal: Proposal; remixes: Awaited<ReturnType<typeof getProposalConnections>>["remixes"] };

export function DesignTab({ proposal, remixes }: DesignTabProps) {
  const { proposal: text } = useDictionary();
  const sections = [
    { id: "core-loop", title: text.coreLoop, body: proposal.gddCoreLoopMd },
    { id: "mechanics", title: text.mechanics, body: proposal.gddMechanicsMd },
    { id: "visual-style", title: text.visualStyle, body: proposal.gddVisualStyleMd },
    { id: "architecture", title: text.architecture, body: proposal.gddArchitectureMd },
  ];
  return (
    <>
      {sections.map(
        ({ id, title, body }) =>
          body && (
            <Panel key={id} id={id} title={title}>
              <div className="max-w-prose">
                <Markdown>{body}</Markdown>
              </div>
            </Panel>
          ),
      )}
      {proposal.seedPromptsMd && (
        <Panel id="prompts" title={text.seedPrompts}>
          <Plate className="p-6">
            <Markdown>{proposal.seedPromptsMd}</Markdown>
            <div className="mt-5 flex justify-end">
              <CopyButton text={codeIn(proposal.seedPromptsMd)} />
            </div>
          </Plate>
        </Panel>
      )}
      <Panel id="remixes" title={text.remixes}>
        {remixes.length === 0 ? (
          <p className="text-muted">{text.noRemixes}</p>
        ) : (
          <ul className="grid gap-2">
            {remixes.map((game) => (
              <li key={game.slug}>
                <Link href={`/games/${game.slug}`} className="link font-semibold">
                  {game.title}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
