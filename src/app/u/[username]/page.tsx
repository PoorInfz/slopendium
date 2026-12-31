import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import type { ReactNode } from "react";
import { ScoreMeter } from "@/components/community/score-meter";
import { CreatorLink } from "@/components/game/creator-link";
import { GameShelf } from "@/components/game/game-box";
import { ProposalList } from "@/components/lab/proposal-list";
import { MemoryCard } from "@/components/profile/memory-card";
import { Panel } from "@/components/ui/panel";
import { getCurrentUser } from "@/lib/auth/session";
import { PROFILE_NETWORKS } from "@/lib/catalog";
import { formatCount, longDate, timeAgo } from "@/lib/dates";
import { getEnv } from "@/lib/env";
import { excerpt } from "@/lib/excerpt";
import { format } from "@/lib/format";
import { useDictionary } from "#dictionary";
import { getDictionary } from "@/lib/i18n";
import { USERNAME_PATTERN } from "@/lib/validation/auth";
import { getProfile, getProfileActivity } from "@/server/profile-queries";

const findProfile = (username: string) => (USERNAME_PATTERN.test(username) ? getProfile(username) : null);

export async function generateMetadata({ params }: PageProps<"/u/[username]">): Promise<Metadata> {
  const { profile: text } = await getDictionary();
  const user = await findProfile((await params).username);
  if (!user) return { robots: { index: false } };
  const { APP_NAME, SITE_X } = getEnv();
  const description = user.bio ?? format(text.metaDescription, { username: user.username, app: APP_NAME });
  const url = `/u/${user.username}`;
  return {
    title: user.username,
    description,
    alternates: { canonical: url },
    openGraph: { type: "profile", username: user.username, title: user.username, description, url, siteName: APP_NAME },
    twitter: {
      card: "summary_large_image",
      site: SITE_X && `@${SITE_X}`,
      title: user.username,
      description,
      creator: user.xHandle ? `@${user.xHandle}` : undefined,
    },
  };
}

// La dirección se enseña entera: el nombre de la red no garantiza a dónde lleva.
const readable = (url: string) => {
  const { host, pathname } = new URL(url);
  return `${host.replace(/^www\./, "")}${pathname.replace(/\/$/, "")}`;
};

type EntryProps = { href: string; title: string; at: Date; body: string | null; children?: ReactNode };

function Entry({ href, title, at, body, children }: EntryProps) {
  const { locale } = useDictionary();
  return (
    <li className="py-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {children}
        <Link href={href} className="link font-semibold">
          {title}
        </Link>
        <span className="text-sm text-muted">{timeAgo(at, locale)}</span>
      </div>
      {body && <p className="mt-1 [overflow-wrap:anywhere] text-muted">{excerpt(body, 200)}</p>}
    </li>
  );
}

export default async function ProfilePage({ params }: PageProps<"/u/[username]">) {
  const { profile: text, collaboratorRole, lab, locale } = await getDictionary();
  const { username } = await params;
  const [user, viewer] = await Promise.all([findProfile(username), getCurrentUser()]);
  if (!user) notFound();
  // Una sola dirección por persona, se escriba como se escriba.
  if (user.username !== username) permanentRedirect(`/u/${user.username}`);

  const activity = await getProfileActivity(user.id);
  const { games, proposals, teams, reviews, messages, plays, votes } = activity;
  const isOwn = viewer?.id === user.id;
  const isEmpty = [games, proposals, teams, reviews, messages].every((list) => list.length === 0);
  const links = PROFILE_NETWORKS.flatMap((network) => user.socialLinks[network] ?? []);
  const stats = [
    { label: text.games, value: games.length },
    { label: text.plays, value: plays },
    { label: text.votes, value: votes },
  ];

  return (
    <article className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <header className="grid gap-x-14 gap-y-9 md:grid-cols-[1fr_17rem] md:items-center">
        <div className="min-w-0">
          <h1 className="text-5xl font-extrabold [overflow-wrap:anywhere] sm:text-6xl">{user.username}</h1>
          {user.bio && <p className="mt-4 max-w-prose text-xl whitespace-pre-line">{user.bio}</p>}
          {(user.xHandle || links.length > 0) && (
            <ul className="mt-4 flex flex-wrap items-baseline gap-x-6 gap-y-1">
              {user.xHandle && (
                <li className="text-lg">
                  <CreatorLink handle={user.xHandle} author={user.username} />
                </li>
              )}
              {links.map((url) => (
                <li key={url} className="min-w-0">
                  <a href={url} rel="noopener nofollow ugc me" className="link block max-w-full truncate py-1">
                    {readable(url)}
                  </a>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-muted">
            {format(text.since, { date: longDate(user.createdAt, locale) })}
            {user.role === "ADMIN" && `. ${text.admin}.`}
          </p>
          <dl
            aria-label={format(text.stats, { username: user.username })}
            className="screen mt-6 inline-flex gap-x-8 px-6 py-3.5 font-mono"
          >
            {stats.map(({ label, value }) => (
              <div key={label} className="flex flex-col-reverse text-center">
                <dt className="text-xs">{label}</dt>
                <dd className="text-2xl leading-tight font-bold">{formatCount(value, locale)}</dd>
              </div>
            ))}
          </dl>
          {isOwn && (
            <div className="mt-6">
              <Link href="/settings" className="btn">
                {text.edit}
              </Link>
            </div>
          )}
        </div>
        <MemoryCard
          username={user.username}
          avatarUrl={user.avatarUrl}
          games={games.length}
          ideas={proposals.length}
          teams={teams.length}
        />
      </header>

      {isEmpty && <p className="mt-14 text-lg">{isOwn ? text.emptyOwn : text.empty}</p>}
      {games.length > 0 && (
        <Panel id="juegos" title={text.gamesTitle}>
          <GameShelf games={games} priority />
        </Panel>
      )}
      {proposals.length > 0 && (
        <Panel id="ideas" title={text.ideasTitle}>
          <ProposalList proposals={proposals} empty={lab.empty} />
        </Panel>
      )}
      {teams.length > 0 && (
        <Panel id="equipos" title={text.teamsTitle}>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {teams.map((team) => (
              <li key={team.slug} className="rounded-xl border border-line bg-raised p-5">
                <Link href={`/ai-lab/${team.slug}`} className="link text-lg font-semibold">
                  {team.title}
                </Link>
                <p className="mt-1.5 flex items-center gap-2 font-semibold text-crew-ink">
                  <span aria-hidden className="led led-crew" />
                  {collaboratorRole[team.role]}
                </p>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <div className="grid gap-x-14 lg:grid-cols-2">
        {reviews.length > 0 && (
          <Panel id="valoraciones" title={text.reviewsTitle}>
            <ul className="divide-y divide-line">
              {reviews.map(({ id, slug, score, ...review }) => (
                <Entry key={id} href={`/games/${slug}?tab=reviews`} {...review}>
                  <ScoreMeter score={score} />
                </Entry>
              ))}
            </ul>
          </Panel>
        )}
        {messages.length > 0 && (
          <Panel id="mensajes" title={text.messagesTitle}>
            <ul className="divide-y divide-line">
              {messages.map(({ id, ...message }) => (
                <Entry key={id} {...message} />
              ))}
            </ul>
          </Panel>
        )}
      </div>
    </article>
  );
}
