import { useDictionary } from "#dictionary";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { PadGlyph } from "@/components/brand/logo";
import { CopyButton } from "@/components/ui/copy-button";
import { Markdown } from "@/components/ui/markdown";
import { Panel, PromptBlock } from "@/components/ui/panel";
import { Plate } from "@/components/ui/plate";
import { CLOSED_SOURCE } from "@/lib/catalog";
import { longDate } from "@/lib/dates";
import { format } from "@/lib/format";
import { getDictionary } from "@/lib/i18n";
import { gameUrl } from "@/lib/validation/community";
import { catalogUrl } from "@/lib/validation/catalog";
import { getLatestReviews } from "@/server/community-queries";
import type { Game, getGameConnections } from "@/server/game-queries";
import { ReviewItem } from "../review-item";
import type { TabProps } from "./tab-props";

function Details({ game }: { game: Game }) {
  const dictionary = useDictionary();
  const { locale } = dictionary;
  const { game: text } = dictionary;
  const license = (code: Game["licenseCode"]) => (
    <span className={code === CLOSED_SOURCE ? undefined : "font-mono text-play-ink"}>{dictionary.license[code]}</span>
  );
  const rows = [
    [text.license, license(game.licenseCode)],
    game.licenseAssets && [text.licenseAssets, license(game.licenseAssets)],
    [text.genre, game.genre.map((code) => dictionary.genre[code]).join(", ")],
    [text.engine, dictionary.engine[game.engine]],
    [text.platforms, game.platforms.map((code) => dictionary.platform[code]).join(", ")],
    [text.status, dictionary.gameStatus[game.status]],
    game.tags.length > 0 && [text.tags, game.tags.join(", ")],
    [text.published, longDate(game.createdAt, locale)],
  ].filter((row) => Array.isArray(row));

  return (
    <Plate className="px-7 py-4">
      <dl className="grid gap-x-10 sm:grid-cols-2">
        {rows.map(([term, value], index) => (
          <div
            key={index}
            className="grid grid-cols-[8.5rem_1fr] gap-4 border-b border-line py-3 last:border-0 sm:nth-last-[2]:odd:border-0"
          >
            <dt className="text-muted">{term}</dt>
            <dd className="min-w-0 break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </Plate>
  );
}

async function LatestReviews({ game, viewer }: Pick<TabProps, "game" | "viewer">) {
  const [{ reviews: text }, reviews] = await Promise.all([getDictionary(), getLatestReviews(game.id)]);
  const isOwn = viewer?.id === game.authorId;
  return (
    <Panel id="reviews" title={text.title}>
      {reviews.length === 0 ? (
        <p className="mb-4 text-muted">{isOwn ? text.ownGame : text.empty}</p>
      ) : (
        <ul className="-mt-4 mb-2 divide-y divide-line">
          {reviews.map((review) => (
            <ReviewItem key={review.id} review={review} canReport={viewer !== null && viewer.id !== review.userId} />
          ))}
        </ul>
      )}
      {(reviews.length > 0 || !isOwn) && (
        <Link href={gameUrl(game.slug, { tab: "reviews" })} scroll={false} className="btn">
          {reviews.length > 0 ? text.seeAll : text.write}
        </Link>
      )}
    </Panel>
  );
}

function Remixes({ slug, remixes }: { slug: string; remixes: { id: string; slug: string; title: string }[] }) {
  const { game: text, lab } = useDictionary();
  return (
    <Panel id="remixes" title={text.remixes}>
      {remixes.length > 0 && (
        <ul className="mb-6 grid gap-2">
          {remixes.map((proposal) => (
            <li key={proposal.id}>
              <Link href={`/ai-lab/${proposal.slug}`} className="link font-semibold">
                {proposal.title}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link href={`/ai-lab/new?remix=${slug}`} className="btn btn-lab">
        <PadGlyph id="rec" className="size-3.5" />
        {lab.remixGame}
      </Link>
    </Panel>
  );
}

type OverviewTabProps = TabProps & { connections: Awaited<ReturnType<typeof getGameConnections>> };

export function OverviewTab({ game, viewer, connections }: OverviewTabProps) {
  const { game: text } = useDictionary();

  return (
    <>
      <Details game={game} />

      <Suspense fallback={null}>
        <LatestReviews game={game} viewer={viewer} />
      </Suspense>

      {game.galleryUrls.length > 0 && (
        <Panel id="screenshots" title={text.gallery}>
          <ul className="grid gap-4 sm:grid-cols-2">
            {game.galleryUrls.map((url, index) => (
              <li key={url}>
                <a href={url}>
                  <Image
                    src={url}
                    alt={format(text.capture, { number: index + 1, title: game.title })}
                    width={1600}
                    height={900}
                    sizes="(min-width: 640px) 30rem, 100vw"
                    className="aspect-video w-full rounded-xl border border-line bg-raised object-contain"
                  />
                </a>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {game.vibeStack.length > 0 && (
        <Panel id="vibe-stack" title={text.vibeStack}>
          <p className="mb-4 text-muted">{text.vibeStackIntro}</p>
          <ul className="flex flex-wrap gap-2.5">
            {game.vibeStack.map((tool) => (
              <li key={tool}>
                <Link href={catalogUrl({ stack: tool })} className="key text-crew-ink">
                  <span aria-hidden className="led led-crew" />
                  {tool}
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {game.vibeLogMd && (
        <Panel id="vibe-log" title={text.vibeLog}>
          <div className="max-w-prose">
            <Markdown>{game.vibeLogMd}</Markdown>
          </div>
        </Panel>
      )}

      {game.seedPrompt && (
        <Panel id="seed-prompt" title={text.seedPrompt}>
          <p className="mb-4 text-muted">{text.seedPromptIntro}</p>
          <PromptBlock action={<CopyButton text={game.seedPrompt} />}>{game.seedPrompt}</PromptBlock>
        </Panel>
      )}

      <Remixes slug={game.slug} remixes={connections.remixes} />
    </>
  );
}
