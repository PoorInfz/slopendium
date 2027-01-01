import { useDictionary } from "#dictionary";
import { Download, GitBranch, Store } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PadGlyph } from "@/components/brand/logo";
import { MarkButtons } from "@/components/community/mark-buttons";
import type { BoxGame } from "@/components/game/cover";
import { CreatorLink, ProfileLink } from "@/components/game/creator-link";
import { CryptoNotice } from "@/components/game/crypto-notice";
import { Rating } from "@/components/game/game-box";
import { GameCase } from "@/components/game/game-case";
import { PlayButton } from "@/components/game/play-button";
import { ContributeTab } from "@/components/game/tabs/contribute-tab";
import { FeedbackTab } from "@/components/game/tabs/feedback-tab";
import { OverviewTab } from "@/components/game/tabs/overview-tab";
import { ReviewsTab } from "@/components/game/tabs/reviews-tab";
import { EXTERNAL } from "@/components/game/tabs/tab-props";
import { RobloxActivity } from "@/components/game/roblox-activity";
import { SteamActivity } from "@/components/game/steam-activity";
import { ShareButton } from "@/components/game/share-button";
import { ReportButton } from "@/components/moderation/report-button";
import { Markdown } from "@/components/ui/markdown";
import { getCurrentUser } from "@/lib/auth/session";
import { GAME_NETWORKS } from "@/lib/catalog";
import { formatCount } from "@/lib/dates";
import { getEnv } from "@/lib/env";
import { format } from "@/lib/format";
import { getDictionary } from "@/lib/i18n";
import { robloxPlaceId } from "@/lib/roblox";
import { gameStructuredData } from "@/lib/structured-data";
import { type GameTab, gameUrl, parseGameView } from "@/lib/validation/community";
import { countFeedback, getViewerMarks } from "@/server/community-queries";
import {
  canEditGame,
  canViewGame,
  type Game,
  getGame,
  getGameConnections,
  getPublishedGame,
} from "@/server/game-queries";

export async function generateMetadata({ params }: PageProps<"/games/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const game = await getPublishedGame(slug);
  if (!game) return { robots: { index: false } };
  const { APP_NAME, SITE_X } = getEnv();
  return {
    title: game.title,
    description: game.summary,
    alternates: { canonical: `/games/${slug}` },
    openGraph: { title: game.title, description: game.summary, url: `/games/${slug}`, siteName: APP_NAME },
    twitter: {
      card: "summary_large_image",
      site: SITE_X && `@${SITE_X}`,
      title: game.title,
      description: game.summary,
      creator: game.creatorX ? `@${game.creatorX}` : undefined,
    },
  };
}

// GameCase is a client component: it only receives what it draws.
const toBoxGame = (game: Game): BoxGame => ({
  title: game.title,
  thumbnailUrl: game.thumbnailUrl,
  creatorX: game.creatorX,
  author: game.author,
  genre: game.genre,
  engine: game.engine,
  platforms: game.platforms,
  status: game.status,
  licenseCode: game.licenseCode,
  crypto: game.crypto,
  cryptoNetwork: game.cryptoNetwork,
  cryptoRealValue: game.cryptoRealValue,
  cryptoFlags: game.cryptoFlags,
  cryptoContractUrl: game.cryptoContractUrl,
  cryptoAuditUrl: game.cryptoAuditUrl,
});

const shareSite = () => {
  const { APP_NAME, APP_URL, SITE_X } = getEnv();
  return { name: APP_NAME, url: APP_URL, x: SITE_X };
};

function Origins({ connections }: { connections: Awaited<ReturnType<typeof getGameConnections>> }) {
  const { game: text } = useDictionary();
  const origins = [
    { label: text.remixOf, proposal: connections.remixOf },
    { label: text.sourceProposal, proposal: connections.source },
  ];
  return origins.map(
    ({ label, proposal }) =>
      proposal && (
        <p key={label} className="mt-3 flex items-center gap-2">
          <PadGlyph id="rec" className="size-3.5 shrink-0 text-lab-ink" />
          <span>
            {label}{" "}
            <Link href={`/ai-lab/${proposal.slug}`} className="link font-semibold">
              {proposal.title}
            </Link>
          </span>
        </p>
      ),
  );
}

export default async function GamePage({ params, searchParams }: PageProps<"/games/[slug]">) {
  const dictionary = await getDictionary();
  const { locale } = dictionary;
  const { game: text, community } = dictionary;
  const { slug } = await params;
  const [game, viewer] = await Promise.all([getGame(slug), getCurrentUser()]);
  if (!game || !canViewGame(game, viewer)) notFound();

  const view = parseGameView(await searchParams);
  const [connections, marks, feedbackTotal] = await Promise.all([
    getGameConnections(game),
    getViewerMarks(game.id, viewer?.id),
    countFeedback(game.id),
  ]);
  const tabProps = { game, viewer, view };
  const tabs: { tab: GameTab; total?: number }[] = [
    { tab: "overview" },
    { tab: "feedback", total: feedbackTotal },
    { tab: "reviews", total: game.ratingsCount },
    { tab: "contribute" },
  ];
  const loginHref = viewer ? null : `/login?next=${encodeURIComponent(gameUrl(game.slug, view))}`;
  const links = [
    { url: game.websiteUrl, label: text.website },
    { url: game.trailerUrl, label: text.trailer },
    ...GAME_NETWORKS.map((network) => ({ url: game.socialLinks[network], label: dictionary.network[network] })),
  ].filter((link) => link.url);

  return (
    <article className="mx-auto max-w-5xl px-4 pt-8 sm:px-6">
      {game.moderationStatus === "PUBLISHED" && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: gameStructuredData(game) }} />
      )}
      {game.moderationStatus !== "PUBLISHED" && (
        <p role="status" className="notice notice-alert mb-6">
          {game.moderationStatus === "PENDING" ? text.pending : text.hidden}
        </p>
      )}

      <header className="mb-7 grid gap-x-10 gap-y-6 md:grid-cols-[1fr_auto] md:items-end">
        <div className="min-w-0">
          <h1 className="text-5xl font-extrabold [overflow-wrap:anywhere] sm:text-6xl">{game.title}</h1>
          <p className="mt-3 max-w-prose text-lg text-muted">{game.summary}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-5">
            <span className="flex items-center gap-2 text-lg">
              {game.creatorX && <span className="text-muted">{text.createdBy}</span>}
              <CreatorLink handle={game.creatorX} author={game.author} />
            </span>
            {game.creatorX && (
              <span className="flex items-center gap-1.5">
                <span className="text-muted">{text.uploadedBy}</span>
                <ProfileLink author={game.author} />
              </span>
            )}
            <Link href={gameUrl(game.slug, { tab: "reviews" })} scroll={false} className="hover:underline">
              <Rating average={game.avgRating} count={game.ratingsCount} />
            </Link>
          </div>
          <Origins connections={connections} />
        </div>
        {canEditGame(game, viewer) && (
          <Link href={`/games/${game.slug}/edit`} className="btn">
            {text.edit}
          </Link>
        )}
      </header>

      <GameCase game={toBoxGame(game)}>
        <Markdown>{game.descriptionMd}</Markdown>
      </GameCase>

      {game.crypto !== "NONE" && (
        <div className="mx-auto mt-6 max-w-3xl">
          <CryptoNotice game={game} app={getEnv().APP_NAME} />
        </div>
      )}

      <div className="mt-5 flex flex-wrap justify-center gap-3">
        {game.demoUrl && <PlayButton slug={game.slug} url={game.demoUrl} />}
        {game.steamUrl && (
          <a href={game.steamUrl} {...EXTERNAL} className={game.demoUrl ? "btn" : "btn btn-play"}>
            <Store aria-hidden size={17} />
            {dictionary.steam.view}
          </a>
        )}
        {game.downloadUrl && (
          <a href={game.downloadUrl} {...EXTERNAL} className={game.demoUrl || game.steamUrl ? "btn" : "btn btn-play"}>
            <Download aria-hidden size={17} />
            {text.download}
          </a>
        )}
        {game.repoUrl && (
          <a href={game.repoUrl} {...EXTERNAL} className="btn">
            <GitBranch aria-hidden size={17} />
            {text.repo}
          </a>
        )}
        <MarkButtons slug={game.slug} upvotes={game.upvotesCount} {...marks} loginHref={loginHref} />
        {game.moderationStatus === "PUBLISHED" && (
          <ShareButton game={{ slug: game.slug, title: game.title, creatorX: game.creatorX }} site={shareSite()} />
        )}
      </div>
      {game.demoUrl && robloxPlaceId(game.demoUrl) && (
        <Suspense fallback={null}>
          <RobloxActivity url={game.demoUrl} />
        </Suspense>
      )}
      {game.steamUrl && (
        <Suspense fallback={null}>
          <SteamActivity url={game.steamUrl} />
        </Suspense>
      )}
      {game.playsCount > 0 && (
        <p className="mt-5 text-center">
          <span className="screen inline-block px-4 py-1.5 font-mono text-sm">
            {format(game.playsCount === 1 ? community.playFrom : community.playsFrom, {
              count: formatCount(game.playsCount, locale),
              app: getEnv().APP_NAME,
            })}
          </span>
        </p>
      )}
      {links.length > 0 && (
        <ul aria-label={text.links} className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-1">
          {links.map(({ url, label }) => (
            <li key={label}>
              <a href={url ?? undefined} {...EXTERNAL} className="link inline-block py-1">
                {label}
              </a>
            </li>
          ))}
        </ul>
      )}

      {viewer?.id !== game.authorId && (
        <div className="mt-4 text-center text-sm">
          <ReportButton target={{ type: "GAME", id: game.id }} title={game.title} loginHref={loginHref} />
        </div>
      )}

      <nav aria-label={community.tabsLabel} id="sections" className="mt-12 mb-9 flex flex-wrap gap-2 sm:gap-3">
        {tabs.map(({ tab, total }) => (
          <Link
            key={tab}
            href={gameUrl(game.slug, { tab })}
            scroll={false}
            aria-current={view.tab === tab ? "page" : undefined}
            className="key key-tab"
          >
            <span aria-hidden className="led" />
            {community.tabs[tab]}
            {total !== undefined && total > 0 && <span className="font-mono text-sm text-muted">{total}</span>}
          </Link>
        ))}
      </nav>
      {view.tab === "overview" && <OverviewTab {...tabProps} connections={connections} />}
      {view.tab === "feedback" && <FeedbackTab {...tabProps} />}
      {view.tab === "reviews" && <ReviewsTab {...tabProps} />}
      {view.tab === "contribute" && <ContributeTab {...tabProps} />}
    </article>
  );
}
