import { useDictionary } from "#dictionary";
import { ChevronUp, Star } from "lucide-react";
import type { ReactNode } from "react";
import { PadGlyph } from "@/components/brand/logo";
import { CLOSED_SOURCE } from "@/lib/catalog";
import { cryptoRisk } from "@/lib/crypto";
import { formatCount, formatScore } from "@/lib/dates";
import { excerpt } from "@/lib/excerpt";
import { format } from "@/lib/format";
import type { GameCardData } from "@/server/game-queries";
import { BoxStage } from "./box-stage";
import { Booklet, Cartridge, Tray } from "./cartridge";
import { type BoxGame, Cover, Spine } from "./cover";
import { CreatorLink } from "./creator-link";
import { NetworkLogo } from "./network-logo";

export function Rating({ average, count }: { average: number; count: number }) {
  const { card, locale } = useDictionary();
  if (count === 0) return null;
  const rating = formatScore(average, locale);
  return (
    <span className="flex shrink-0 items-center gap-1 font-semibold">
      <Star aria-hidden size={15} fill="currentColor" className="text-play-ink" />
      <span aria-hidden>{rating}</span>
      <span className="sr-only">{format(card.rating, { rating, count })}</span>
    </span>
  );
}

const SIZES = "(min-width: 1024px) 19rem, (min-width: 640px) 36vw, 50vw";

type BoxProps = { game: BoxGame; instructions: string; title?: ReactNode; action?: string; priority?: boolean };

// Caja con volumen: lomo, bandeja con el cartucho y tapa. La cara interior de la
// tapa lleva el librillo de instrucciones. La abre BoxStage.
export function Box({ game, instructions, title, action, priority }: BoxProps) {
  const { game: text } = useDictionary();
  return (
    <div className="box">
      <div className="box-ground" />
      <div className="box-body">
        <Spine title={game.title} />
        <div className="box-face">
          <Tray
            footer={
              action && (
                <span className="tray-action">
                  <PadGlyph id="play" className="h-[1em]" />
                  {action}
                </span>
              )
            }
          >
            <Cartridge title={game.title} image={game.thumbnailUrl} sizes={SIZES} eager={priority} />
          </Tray>
        </div>
        <div className="box-lid">
          <div className="box-face">
            <Cover game={game} title={title} sizes={SIZES} priority={priority} />
          </div>
          <div className="box-face box-lid-inside" aria-hidden>
            <Booklet>
              <p className="booklet-title booklet-heading">{text.instructions}</p>
              <p className="booklet-text">{instructions}</p>
            </Booklet>
          </div>
        </div>
      </div>
    </div>
  );
}

function Activity({ votes, plays }: { votes: number; plays: number }) {
  const { card, locale } = useDictionary();
  const items = [
    {
      value: votes,
      label: votes === 1 ? card.vote : card.votes,
      icon: <ChevronUp aria-hidden size={15} strokeWidth={3} />,
    },
    { value: plays, label: plays === 1 ? card.play : card.plays, icon: <PadGlyph id="play" className="size-2.5" /> },
  ].filter((item) => item.value > 0);
  return (
    <ul className="mt-1.5 flex gap-4 font-mono text-xs">
      {items.map(({ value, label, icon }) => (
        <li
          key={label}
          className="flex items-center gap-1"
          title={format(label, { count: formatCount(value, locale) })}
        >
          {icon}
          <span aria-hidden>{formatCount(value, locale)}</span>
          <span className="sr-only">{format(label, { count: formatCount(value, locale) })}</span>
        </li>
      ))}
    </ul>
  );
}

export function GameCard({ game, priority }: { game: GameCardData; priority?: boolean }) {
  const dictionary = useDictionary();
  const risk = cryptoRisk(game);
  return (
    <article>
      <BoxStage href={`/games/${game.slug}`} label={format(dictionary.card.viewGame, { title: game.title })}>
        <Box
          game={game}
          instructions={excerpt(game.descriptionStart)}
          title={<h3>{game.title}</h3>}
          action={dictionary.card.view}
          priority={priority}
        />
      </BoxStage>
      <div className="mt-3 flex items-center justify-between gap-3">
        <CreatorLink handle={game.creatorX} author={game.author} />
        <Rating average={game.avgRating} count={game.ratingsCount} />
      </div>
      <p className="mt-0.5 line-clamp-3 text-sm text-muted">{game.summary}</p>
      <p className="mt-2 font-mono text-xs text-muted">
        {dictionary.engine[game.engine]} /{" "}
        <span className={game.licenseCode === CLOSED_SOURCE ? undefined : "text-play-ink"}>
          {dictionary.license[game.licenseCode]}
        </span>
        {risk && (
          <>
            {" / "}
            <NetworkLogo
              network={game.cryptoNetwork}
              alt={game.cryptoNetwork ? dictionary.crypto.networks[game.cryptoNetwork] : ""}
              className="mr-1 inline size-4 rounded-sm align-[-0.2em]"
            />
            <span
              className={risk.level === "HIGH" ? "text-alert" : risk.level === "MEDIUM" ? "text-lab-ink" : undefined}
            >
              {dictionary.crypto.badges[risk.level]}
            </span>
          </>
        )}
      </p>
      <Activity votes={game.upvotesCount} plays={game.playsCount} />
    </article>
  );
}

export function GameShelf({ games, priority = false }: { games: GameCardData[]; priority?: boolean }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-7 lg:grid-cols-4">
      {games.map((game, index) => (
        <li key={game.id}>
          <GameCard game={game} priority={priority && index < 4} />
        </li>
      ))}
    </ul>
  );
}
