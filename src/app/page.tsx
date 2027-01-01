import { useDictionary } from "#dictionary";
import { Users } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { PadGlyph } from "@/components/brand/logo";
import { CreatorLink, ProfileLink } from "@/components/game/creator-link";
import { ScoreMeter } from "@/components/community/score-meter";
import { GameShelf } from "@/components/game/game-box";
import { RankingPanel } from "@/components/game/ranking-panel";
import { ProposalList } from "@/components/lab/proposal-list";
import { Plate } from "@/components/ui/plate";
import { formatCount, timeAgo } from "@/lib/dates";
import { excerpt } from "@/lib/excerpt";
import { format } from "@/lib/format";
import { getDictionary } from "@/lib/i18n";
import { catalogUrl } from "@/lib/validation/catalog";
import { gameUrl } from "@/lib/validation/community";
import { contributionUrl, type GameCardData, getHomeGames, getSiteTotals, type HomeGames } from "@/server/game-queries";
import { getHomeReviews, type HomeReview } from "@/server/community-queries";
import { MIN_PLAYERS } from "@/server/rankings";
import { getTrendingProposals } from "@/server/proposal-queries";

type SectionProps = {
  id: string;
  title: string;
  intro?: string;
  more?: { href: string; label: string };
  children: ReactNode;
};

function Section({ id, title, intro, more, children }: SectionProps) {
  return (
    <section aria-labelledby={`${id}-title`} id={id} className="mx-auto max-w-6xl px-4 pt-20 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
        <div>
          <h2 id={`${id}-title`} className="heading text-3xl sm:text-4xl">
            {title}
          </h2>
          {intro && <p className="mt-2 max-w-prose text-muted">{intro}</p>}
        </div>
        {more && (
          <Link href={more.href} className="link py-1 font-semibold">
            {more.label}
          </Link>
        )}
      </div>
      <div className="mt-7">{children}</div>
    </section>
  );
}

function Console({ totals }: { totals: Awaited<ReturnType<typeof getSiteTotals>> }) {
  const { home, locale } = useDictionary();
  const readings = [
    [formatCount(totals.games, locale), home.screenGames],
    [formatCount(totals.plays, locale), home.screenPlays],
    [formatCount(totals.ideas, locale), home.screenIdeas],
  ];
  const pads = [
    {
      href: "/games",
      label: home.padPlay,
      hint: home.padPlayHint,
      icon: <PadGlyph id="play" className="size-full" />,
      look: "[--pad:var(--play)]",
    },
    {
      href: "/ai-lab",
      label: home.padLab,
      hint: home.padLabHint,
      icon: <PadGlyph id="rec" className="size-full" />,
      look: "[--pad:var(--lab)]",
    },
    {
      href: "/submit",
      label: home.padUpload,
      hint: home.padUploadHint,
      icon: <PadGlyph id="plus" className="size-full" />,
      look: "text-[#f5f3ee]",
    },
    {
      href: "/games?seeking=1",
      label: home.padTeam,
      hint: home.padTeamHint,
      icon: <Users aria-hidden className="size-full" />,
      look: "[--pad:var(--crew)]",
    },
  ];
  // The four pads share a font size: the one that fits the longest word.
  const labelSize = pads.some((pad) => pad.label.length > 6) ? "text-xl sm:text-[1.7rem]" : "text-2xl sm:text-4xl";
  return (
    <Plate className="console">
      <dl aria-label={home.screen} className="screen grid grid-cols-3 px-4 py-3 text-center font-mono sm:px-6">
        {readings.map(([value, label]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-xs sm:text-sm">{label}</dt>
            <dd className="text-2xl leading-tight font-bold sm:text-3xl">{value}</dd>
          </div>
        ))}
      </dl>
      <nav aria-label={home.pads} className="deck">
        {pads.map((pad) => (
          <Link key={pad.href} href={pad.href} className={`pad ${pad.look}`}>
            <span className="size-8 sm:size-11">{pad.icon}</span>
            <span>
              <span className={`block font-display leading-none font-extrabold tracking-tight ${labelSize}`}>
                {pad.label}
              </span>
              <span className="mt-1.5 block text-sm sm:text-base">{pad.hint}</span>
            </span>
          </Link>
        ))}
      </nav>
      <div aria-hidden className="grille" />
    </Plate>
  );
}

function JoinTeam({ game }: { game: GameCardData }) {
  const { card } = useDictionary();
  const url = contributionUrl(game);
  if (!url) return null;
  return (
    <a
      href={url}
      rel="noopener nofollow ugc"
      aria-label={format(card.joinTeamOf, { title: game.title })}
      className="btn btn-crew justify-self-start"
    >
      {card.joinTeam}
    </a>
  );
}

function OpenRoles({ games }: { games: GameCardData[] }) {
  const { card, contributionRole } = useDictionary();
  return (
    <Plate className="px-6 sm:px-8">
      <ul className="divide-y divide-line">
        {games.map((game) => (
          <li key={game.id} className="grid gap-x-8 gap-y-3 py-6 md:grid-cols-[1fr_1.3fr_auto] md:items-center">
            <div>
              <h3 className="font-display text-xl leading-tight font-bold">
                <Link href={gameUrl(game.slug, { tab: "contribute" })} className="underline-offset-4 hover:underline">
                  {game.title}
                </Link>
              </h3>
              <CreatorLink handle={game.creatorX} author={game.author} />
            </div>
            <p>
              <span className="text-muted">{card.looksFor}</span>{" "}
              <span className="font-semibold text-crew-ink">
                {game.contributionRoles.map((role) => contributionRole[role]).join(", ")}
              </span>
            </p>
            <JoinTeam game={game} />
          </li>
        ))}
      </ul>
    </Plate>
  );
}

function Rankings({ games }: { games: HomeGames }) {
  const { home, card, platform, locale } = useDictionary();
  const percent = new Intl.NumberFormat(locale, { style: "percent" });
  const changeLabels = {
    page: home.updatedPage,
    repo: home.updatedRepo,
    roblox: platform.roblox,
    steam: platform.steam,
  };
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <RankingPanel
        title={home.updated}
        empty={home.updatedEmpty}
        sort="updated"
        games={games.updated}
        reading={(game) => `${changeLabels[game.changedIn]}, ${timeAgo(game.lastChangeAt, locale)}`}
      />
      <RankingPanel
        title={home.voted}
        empty={home.votedEmpty}
        sort="popular"
        games={games.voted}
        reading={(game) =>
          format(game.upvotesCount === 1 ? card.vote : card.votes, { count: formatCount(game.upvotesCount, locale) })
        }
      />
      <RankingPanel
        title={home.retaining}
        hint={home.retainingHint}
        empty={format(home.retainingEmpty, { count: MIN_PLAYERS })}
        sort="retention"
        games={games.retaining}
        reading={(game) => percent.format(game.retentionRate)}
      />
    </div>
  );
}

function Reviews({ reviews }: { reviews: HomeReview[] }) {
  const { locale } = useDictionary();
  return (
    <ul className="grid gap-6 lg:grid-cols-3">
      {reviews.map((review) => (
        <li key={review.id}>
          <Plate className="flex h-full flex-col gap-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <Link href={gameUrl(review.slug, { tab: "reviews" })} className="link text-lg font-semibold">
                {review.title}
              </Link>
              <ScoreMeter score={review.score} />
            </div>
            <p className="[overflow-wrap:anywhere]">{excerpt(review.body, 220)}</p>
            <p className="mt-auto flex flex-wrap items-center gap-x-3 text-sm text-muted">
              <ProfileLink author={review.author} />
              {timeAgo(review.at, locale)}
            </p>
          </Plate>
        </li>
      ))}
    </ul>
  );
}

export default async function HomePage() {
  const { site, home, lab } = await getDictionary();
  const [games, proposals, totals, reviews] = await Promise.all([
    getHomeGames(),
    getTrendingProposals(),
    getSiteTotals(),
    getHomeReviews(),
  ]);
  const { trending, featured, recent, seeking } = games;
  const allGames = { href: "/games", label: home.seeAll };

  return (
    <>
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-10 sm:px-6 lg:grid-cols-[1fr_31rem] lg:gap-14 lg:pt-16">
        <div>
          <h1 className="text-5xl font-extrabold sm:text-6xl">
            {/* Each sentence of the slogan starts on its own line. */}
            {site.slogan.split(/(?<=\.) /).map((sentence) => (
              <span key={sentence} className="block">
                {sentence}{" "}
              </span>
            ))}
          </h1>
          <p className="mt-6 max-w-lg text-lg text-muted">{site.description}</p>
        </div>
        <Console totals={totals} />
      </div>
      {trending.length > 0 && (
        <Section
          id="trending"
          title={home.trending}
          intro={home.trendingIntro}
          more={{ href: catalogUrl({ sort: "trending" }), label: home.seeAll }}
        >
          <GameShelf games={trending} priority />
        </Section>
      )}
      <Section id="leaderboards" title={home.rankings}>
        <Rankings games={games} />
      </Section>
      {reviews.length > 0 && (
        <Section id="reviews" title={home.reviews} intro={home.reviewsIntro}>
          <Reviews reviews={reviews} />
        </Section>
      )}
      {recent.length > 0 && (
        <Section id="recent" title={home.recent} more={allGames}>
          <GameShelf games={recent} />
        </Section>
      )}
      <Section
        id="ai-lab"
        title={home.proposals}
        intro={home.proposalsIntro}
        more={{ href: "/ai-lab", label: lab.seeAll }}
      >
        <ProposalList proposals={proposals} empty={home.emptyProposals} />
      </Section>
      <Section id="games" title={home.featured} more={{ href: catalogUrl({ sort: "rating" }), label: home.seeAll }}>
        {featured.length > 0 ? <GameShelf games={featured} /> : <p className="text-muted">{home.emptyGames}</p>}
      </Section>
      {seeking.length > 0 && (
        <Section
          id="teams"
          title={home.contribute}
          intro={home.contributeIntro}
          more={{ href: "/games?seeking=1", label: home.seeAllContribute }}
        >
          <OpenRoles games={seeking} />
        </Section>
      )}
    </>
  );
}
