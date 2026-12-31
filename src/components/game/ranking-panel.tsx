import { useDictionary } from "#dictionary";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Plate } from "@/components/ui/plate";
import { format } from "@/lib/format";
import { catalogUrl, type GameSort } from "@/lib/validation/catalog";
import type { RankedGame } from "@/server/game-queries";

type RankingPanelProps = {
  title: string;
  hint?: string;
  empty: string;
  sort: GameSort;
  games: RankedGame[];
  reading: (game: RankedGame) => ReactNode;
};

export function RankingPanel({ title, hint, empty, sort, games, reading }: RankingPanelProps) {
  const { home } = useDictionary();
  return (
    <Plate className="flex flex-col p-6">
      <h3 className="font-display text-2xl leading-tight font-bold">{title}</h3>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      {games.length === 0 ? (
        <p className="mt-4 text-muted">{empty}</p>
      ) : (
        <ol className="mt-3 divide-y divide-line">
          {games.map((game, index) => (
            <li key={game.id}>
              <Link
                href={`/games/${game.slug}`}
                className="group grid grid-cols-[1.25rem_4.5rem_1fr] items-center gap-3 py-3"
              >
                <span className="font-mono text-lg font-bold text-play-ink">{index + 1}</span>
                <Image
                  src={game.thumbnailUrl}
                  alt=""
                  width={160}
                  height={90}
                  sizes="5rem"
                  className="aspect-video rounded-md object-cover ring-2 ring-field"
                />
                <span className="min-w-0">
                  <span className="block truncate font-semibold underline-offset-4 group-hover:underline">
                    {game.title}
                  </span>
                  <span className="block truncate font-mono text-sm text-muted">{reading(game)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
      <Link
        href={catalogUrl({ sort })}
        aria-label={format(home.fullRanking, { name: title })}
        className="link mt-auto self-start pt-4 pb-1 font-semibold"
      >
        {home.seeRanking}
      </Link>
    </Plate>
  );
}
