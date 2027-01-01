import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeleteButton } from "@/components/submit/delete-button";
import { type GameDraft, GameForm } from "@/components/submit/game-form";
import { requireUser } from "@/lib/auth/session";
import { CLOSED_SOURCE } from "@/lib/catalog";
import { getEnv } from "@/lib/env";
import { format } from "@/lib/format";
import { getDictionary } from "@/lib/i18n";
import { deleteGameAction } from "@/server/game-actions";
import { canEditGame, type Game, getGame } from "@/server/game-queries";
import { getRemixOptions } from "@/server/proposal-queries";

export const metadata: Metadata = { robots: { index: false } };

function toDraft(game: Game): GameDraft {
  return {
    title: game.title,
    summary: game.summary,
    descriptionMd: game.descriptionMd,
    genre: game.genre,
    tags: game.tags,
    platforms: game.platforms,
    status: game.status,
    engine: game.engine,
    repoUrl: game.repoUrl ?? "",
    licenseCode: game.licenseCode,
    licenseAssets: game.licenseAssets === CLOSED_SOURCE ? "" : (game.licenseAssets ?? ""),
    thumbnailUrl: game.thumbnailUrl,
    galleryUrls: game.galleryUrls,
    trailerUrl: game.trailerUrl ?? "",
    creatorX: game.creatorX ? `@${game.creatorX}` : "",
    demoUrl: game.demoUrl ?? "",
    steamUrl: game.steamUrl ?? "",
    downloadUrl: game.downloadUrl ?? "",
    websiteUrl: game.websiteUrl ?? "",
    socialLinks: game.socialLinks,
    vibeStack: game.vibeStack,
    vibeLogMd: game.vibeLogMd ?? "",
    seedPrompt: game.seedPrompt ?? "",
    remixOfProposalId: game.remixOfProposalId ?? "",
    crypto: game.crypto,
    cryptoNetwork: game.cryptoNetwork ?? "",
    cryptoToken: game.cryptoToken ?? "",
    cryptoPurpose: game.cryptoPurpose ?? "",
    cryptoRealValue: game.cryptoRealValue,
    cryptoFlags: game.cryptoFlags,
    cryptoContractUrl: game.cryptoContractUrl ?? "",
    cryptoAuditUrl: game.cryptoAuditUrl ?? "",
    seekingContributors: game.seekingContributors,
    contributionRoles: game.contributionRoles,
    issuesUrl: game.issuesUrl ?? "",
    contributingUrl: game.contributingUrl ?? "",
    localSetupMd: game.localSetupMd ?? "",
  };
}

export default async function EditGamePage({ params }: PageProps<"/games/[slug]/edit">) {
  const { submit } = await getDictionary();
  const { slug } = await params;
  const user = await requireUser(`/games/${slug}/edit`);
  const game = await getGame(slug);
  if (!game || !canEditGame(game, user)) notFound();

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <h1 className="heading mb-10 text-5xl font-extrabold [overflow-wrap:anywhere]">
        {format(submit.editTitle, { title: game.title })}
      </h1>
      <GameForm
        slug={game.slug}
        initial={toDraft(game)}
        proposals={await getRemixOptions()}
        author={game.author}
        app={getEnv().APP_NAME}
      />
      <div className="mt-16 border-t border-line pt-8">
        <DeleteButton
          label={submit.delete}
          title={format(submit.deleteTitle, { title: game.title })}
          body={submit.deleteBody}
          action={deleteGameAction.bind(null, game.slug)}
        />
      </div>
    </div>
  );
}
