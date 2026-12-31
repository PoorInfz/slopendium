import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProposalForm } from "@/components/lab/proposal-form";
import { DeleteButton } from "@/components/submit/delete-button";
import { requireUser } from "@/lib/auth/session";
import { format } from "@/lib/format";
import { getDictionary } from "@/lib/i18n";
import { deleteProposalAction } from "@/server/proposal-actions";
import { findEditableProposal } from "@/server/proposal-links";
import { getProposal, getRemixableGames } from "@/server/proposal-queries";

export const metadata: Metadata = { robots: { index: false } };

export default async function EditProposalPage({ params }: PageProps<"/ai-lab/[slug]/edit">) {
  const { lab, submit } = await getDictionary();
  const { slug } = await params;
  const user = await requireUser(`/ai-lab/${slug}/edit`);
  const [editable, proposal] = await Promise.all([findEditableProposal(slug, user), getProposal(slug)]);
  if (!editable || !proposal) notFound();

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <h1 className="heading mb-10 text-5xl font-extrabold [overflow-wrap:anywhere]">
        {format(lab.formEditTitle, { title: proposal.title })}
      </h1>
      <ProposalForm
        slug={proposal.slug}
        initial={{
          title: proposal.title,
          pitch: proposal.pitch,
          targetAudience: proposal.targetAudience ?? "",
          genre: proposal.genre,
          aiFocus: proposal.aiFocus,
          status: proposal.status,
          gddCoreLoopMd: proposal.gddCoreLoopMd,
          gddMechanicsMd: proposal.gddMechanicsMd,
          gddVisualStyleMd: proposal.gddVisualStyleMd ?? "",
          gddArchitectureMd: proposal.gddArchitectureMd ?? "",
          seedPromptsMd: proposal.seedPromptsMd ?? "",
          repoUrl: proposal.repoUrl ?? "",
          prototypeUrl: proposal.prototypeUrl ?? "",
          boardUrl: proposal.boardUrl ?? "",
          discordUrl: proposal.socialLinks.discord ?? "",
          remixOfGameId: proposal.remixOfGameId ?? "",
        }}
        games={await getRemixableGames()}
        author={proposal.author}
        authorX={proposal.authorX}
        isReleased={proposal.linkedGameId !== null}
      />
      <div className="mt-16 border-t border-line pt-8">
        <DeleteButton
          label={lab.delete}
          title={format(submit.deleteTitle, { title: proposal.title })}
          body={lab.deleteBody}
          action={deleteProposalAction.bind(null, proposal.slug)}
        />
      </div>
    </div>
  );
}
