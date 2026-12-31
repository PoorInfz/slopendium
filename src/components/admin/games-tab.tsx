import { useDictionary } from "#dictionary";
import Image from "next/image";
import Link from "next/link";
import { ProfileLink } from "@/components/game/creator-link";
import { ActionButton } from "@/components/ui/action-button";
import { Pagination } from "@/components/ui/pagination";
import { timeAgo } from "@/lib/dates";
import { getEnv } from "@/lib/env";
import { getDictionary } from "@/lib/i18n";
import { type AdminView, adminUrl } from "@/lib/validation/report";
import { setFeaturedAction, setHiddenAction } from "@/server/admin-actions";
import { type AdminGame, getAdminGames } from "@/server/moderation";

const LEDS = { PUBLISHED: "led-on", PENDING: "led-busy", HIDDEN: "" };

function GameActions({ game }: { game: AdminGame }) {
  const { admin } = useDictionary();
  const target = { type: "GAME" as const, id: game.id };
  const describe = (label: string) => `${label}: ${game.title}`;
  if (game.moderationStatus === "PENDING") {
    return (
      <>
        <ActionButton
          className="btn btn-play"
          description={describe(admin.approve)}
          action={setHiddenAction.bind(null, target, false)}
        >
          {admin.approve}
        </ActionButton>
        <ActionButton
          className="btn"
          description={describe(admin.reject)}
          action={setHiddenAction.bind(null, target, true)}
        >
          {admin.reject}
        </ActionButton>
      </>
    );
  }
  if (game.moderationStatus === "HIDDEN") {
    return (
      <ActionButton
        className="btn"
        description={describe(admin.show)}
        action={setHiddenAction.bind(null, target, false)}
      >
        {admin.show}
      </ActionButton>
    );
  }
  const featureLabel = game.isFeatured ? admin.unfeature : admin.feature;
  return (
    <>
      <ActionButton
        className="btn"
        description={describe(featureLabel)}
        action={setFeaturedAction.bind(null, game.id, !game.isFeatured)}
      >
        {featureLabel}
      </ActionButton>
      <ActionButton
        className="btn"
        description={describe(admin.hide)}
        action={setHiddenAction.bind(null, target, true)}
      >
        {admin.hide}
      </ActionButton>
    </>
  );
}

export async function GamesTab({ view, pending }: { view: AdminView; pending: boolean }) {
  const { admin, license, locale } = await getDictionary();
  const { games, page, pages } = await getAdminGames({ pending, q: view.q, page: view.page });
  return (
    <>
      {pending ? (
        getEnv().MODERATION_MODE === "auto" && <p className="mb-5 text-muted">{admin.pendingAuto}</p>
      ) : (
        <form action="/admin" className="mb-6 flex flex-wrap items-end gap-3">
          <input type="hidden" name="tab" value="games" />
          <label className="grid min-w-56 flex-1 gap-1.5 font-semibold">
            {admin.search}
            <input type="search" name="q" defaultValue={view.q} maxLength={100} className="input font-normal" />
          </label>
          <button type="submit" className="btn">
            {admin.searchSubmit}
          </button>
        </form>
      )}
      {games.length === 0 ? (
        <p className="text-muted">{pending ? admin.emptyPending : admin.emptyGames}</p>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {games.map((game) => (
            <li
              key={game.id}
              className="grid grid-cols-[6.5rem_1fr] items-center gap-x-5 gap-y-3 py-4 md:grid-cols-[6.5rem_1fr_auto]"
            >
              <Image
                src={game.thumbnailUrl}
                alt=""
                width={208}
                height={117}
                className="aspect-video w-full rounded-lg border border-line object-cover"
              />
              <div className="min-w-0">
                <Link href={`/games/${game.slug}`} className="link text-lg font-semibold">
                  {game.title}
                </Link>
                <p className="flex flex-wrap items-center gap-x-4 text-sm text-muted">
                  <ProfileLink author={game.author} />
                  <span>{timeAgo(game.createdAt, locale)}</span>
                  <span className="font-mono">{license[game.licenseCode]}</span>
                  <span className="flex items-center gap-2">
                    <span aria-hidden className={`led ${LEDS[game.moderationStatus]}`} />
                    {admin.status[game.moderationStatus]}
                  </span>
                  {game.isFeatured && <span className="font-semibold text-play-ink">{admin.featured}</span>}
                </p>
                {pending && <p className="mt-1">{game.summary}</p>}
              </div>
              <div className="col-span-2 flex flex-wrap items-center gap-3 md:col-span-1">
                <GameActions game={game} />
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={page} pages={pages} href={(target) => adminUrl({ ...view, page: target })} />
    </>
  );
}
