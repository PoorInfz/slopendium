import "server-only";
import {
  and,
  arrayContains,
  arrayOverlaps,
  count,
  desc,
  eq,
  gt,
  inArray,
  ne,
  or,
  sum,
  type SQL,
  sql,
} from "drizzle-orm";
import { cache } from "react";
import { getDb } from "@/db";
import { aiProposals, gameFavorites, games, users } from "@/db/schema";
import { CLOSED_SOURCE, ENGINES, GENRES } from "@/lib/catalog";
import { allDictionaries } from "@/lib/i18n";
import type { GameFilters, GameSort } from "@/lib/validation/catalog";
import {
  changedInRepo,
  changedSincePublished,
  hasEnoughPlayers,
  lastChangeAt,
  retentionRate,
  retentionScore,
  trendingScore,
} from "./rankings";

export const PAGE_SIZE = 24;

const cardColumns = {
  id: games.id,
  slug: games.slug,
  title: games.title,
  summary: games.summary,
  thumbnailUrl: games.thumbnailUrl,
  // Basta para la primera página del librillo.
  descriptionStart: sql<string>`left(${games.descriptionMd}, 900)`,
  platforms: games.platforms,
  genre: games.genre,
  engine: games.engine,
  licenseCode: games.licenseCode,
  status: games.status,
  creatorX: games.creatorX,
  issuesUrl: games.issuesUrl,
  contributingUrl: games.contributingUrl,
  repoUrl: games.repoUrl,
  websiteUrl: games.websiteUrl,
  contributionRoles: games.contributionRoles,
  crypto: games.crypto,
  cryptoNetwork: games.cryptoNetwork,
  cryptoRealValue: games.cryptoRealValue,
  cryptoFlags: games.cryptoFlags,
  cryptoContractUrl: games.cryptoContractUrl,
  cryptoAuditUrl: games.cryptoAuditUrl,
  avgRating: games.avgRating,
  ratingsCount: games.ratingsCount,
  upvotesCount: games.upvotesCount,
  playsCount: games.playsCount,
  author: users.username,
};

const published = eq(games.moderationStatus, "PUBLISHED");

const selectCards = () =>
  getDb().select(cardColumns).from(games).innerJoin(users, eq(users.id, games.authorId)).$dynamic();

export const getGamesBy = (authorId: string) =>
  selectCards()
    .where(and(published, eq(games.authorId, authorId)))
    .orderBy(desc(games.createdAt));

export type GameCardData = Awaited<ReturnType<typeof selectCards>>[number];

const simplify = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// Busca por el principio de cada palabra ("plat" encuentra "plataformas"). Los
// géneros y motores se guardan con un código, así que además se compara con su
// nombre visible en cualquiera de los idiomas del sitio.
function matchesSearch(text: string): SQL | undefined {
  const words = simplify(text).match(/[\p{L}\p{N}]+/gu);
  if (!words) return undefined;
  return and(
    ...words.map((word) => {
      const isMatch = (label: string) =>
        simplify(label)
          .split(/[^\p{L}\p{N}]+/u)
          .some((part) => part.startsWith(word));
      const genres = GENRES.filter((code) => allDictionaries.some(({ genre }) => isMatch(genre[code])));
      const engines = ENGINES.filter((code) => allDictionaries.some(({ engine }) => isMatch(engine[code])));
      return or(
        sql`${games.search} @@ to_tsquery('simple', ${`${word}:*`})`,
        genres.length > 0 ? arrayOverlaps(games.genre, genres) : undefined,
        engines.length > 0 ? inArray(games.engine, engines) : undefined,
      );
    }),
  );
}

const recentFeedback = sql`(
  select count(*) from game_feedback f
  where f.game_id = ${games.id} and not f.is_hidden and f.deleted_at is null and f.created_at > now() - interval '30 days'
)`;

const ORDER: Record<GameSort, SQL[]> = {
  recent: [desc(games.createdAt)],
  rating: [desc(games.avgRating), desc(games.ratingsCount), desc(games.createdAt)],
  popular: [desc(games.upvotesCount), desc(games.createdAt)],
  plays: [desc(games.playsCount), desc(games.createdAt)],
  trending: [desc(trendingScore), desc(games.createdAt)],
  updated: [desc(lastChangeAt), desc(games.createdAt)],
  retention: [sql`${retentionScore} desc nulls last`, desc(games.playsCount), desc(games.createdAt)],
  feedback: [desc(recentFeedback), desc(games.createdAt)],
};

export async function searchGames(filters: GameFilters, viewerId: string | undefined) {
  const where = and(
    published,
    filters.q ? matchesSearch(filters.q) : undefined,
    filters.genre && arrayContains(games.genre, [filters.genre]),
    filters.platform && arrayContains(games.platforms, [filters.platform]),
    filters.stack ? arrayContains(games.vibeStack, [filters.stack]) : undefined,
    filters.license && eq(games.licenseCode, filters.license),
    filters.engine && eq(games.engine, filters.engine),
    filters.status && eq(games.status, filters.status),
    filters.open && ne(games.licenseCode, CLOSED_SOURCE),
    filters.crypto && (filters.crypto === "no" ? eq : ne)(games.crypto, "NONE"),
    filters.saved && viewerId
      ? inArray(
          games.id,
          getDb().select({ id: gameFavorites.gameId }).from(gameFavorites).where(eq(gameFavorites.userId, viewerId)),
        )
      : undefined,
    filters.seeking && eq(games.seekingContributors, true),
  );
  const [summary] = await getDb().select({ total: count() }).from(games).where(where);
  const total = summary?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // Un enlace antiguo puede apuntar a una página que ya no existe.
  const page = Math.min(filters.page, pages);
  const results = await selectCards()
    .where(where)
    .orderBy(...ORDER[filters.sort], games.id)
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  return { results, total, page, pages };
}

type ContributionLinks = Pick<Game, "issuesUrl" | "contributingUrl" | "repoUrl" | "creatorX" | "websiteUrl">;

// Adónde ir para sumarse: a las tareas, a la guía o al código y, si no hay nada
// de eso, a hablar con quien lo ha creado.
export const contributionUrl = (game: ContributionLinks): string | null =>
  game.issuesUrl ??
  game.contributingUrl ??
  game.repoUrl ??
  (game.creatorX && `https://x.com/${game.creatorX}`) ??
  game.websiteUrl;

// Herramientas que usa algún juego publicado, de más a menos frecuente.
export async function getVibeTools(): Promise<string[]> {
  const rows = await getDb().execute<{ tool: string }>(sql`
    select tool from ${games}, unnest(${games.vibeStack}) as tool
    where ${published} group by tool order by count(*) desc, tool limit 60`);
  return rows.map((row) => row.tool);
}

// Lo que enseña la pantalla de la portada.
export async function getSiteTotals() {
  const [[totals], [ideas]] = await Promise.all([
    getDb()
      .select({ games: count(), plays: sum(games.playsCount).mapWith(Number) })
      .from(games)
      .where(published),
    getDb().select({ total: count() }).from(aiProposals).where(eq(aiProposals.moderationStatus, "PUBLISHED")),
  ]);
  return { games: totals?.games ?? 0, plays: totals?.plays ?? 0, ideas: ideas?.total ?? 0 };
}

const RANKING_SIZE = 5;
const SHELF_SIZE = 4;

export async function getHomeGames() {
  const db = getDb();
  const rankingColumns = {
    id: games.id,
    slug: games.slug,
    title: games.title,
    thumbnailUrl: games.thumbnailUrl,
    upvotesCount: games.upvotesCount,
    lastChangeAt,
    changedInRepo,
    retentionRate,
  };
  const ranking = () => db.select(rankingColumns).from(games).$dynamic();

  const [trending, featured, recent, seeking, updated, voted, retaining] = await Promise.all([
    selectCards()
      .where(and(published, sql`${trendingScore} > 0`))
      .orderBy(...ORDER.trending)
      .limit(SHELF_SIZE),
    selectCards()
      .where(published)
      .orderBy(desc(games.isFeatured), ...ORDER.rating)
      .limit(SHELF_SIZE),
    selectCards()
      .where(published)
      .orderBy(...ORDER.recent)
      .limit(SHELF_SIZE),
    selectCards()
      .where(and(published, eq(games.seekingContributors, true)))
      .orderBy(...ORDER.updated)
      .limit(SHELF_SIZE),
    ranking()
      .where(and(published, changedSincePublished))
      .orderBy(...ORDER.updated)
      .limit(RANKING_SIZE),
    ranking()
      .where(and(published, gt(games.upvotesCount, 0)))
      .orderBy(...ORDER.popular)
      .limit(RANKING_SIZE),
    ranking()
      .where(and(published, hasEnoughPlayers, sql`${retentionRate} > 0`))
      .orderBy(...ORDER.retention)
      .limit(RANKING_SIZE),
  ]);
  return { trending, featured, recent, seeking, updated, voted, retaining };
}

export type HomeGames = Awaited<ReturnType<typeof getHomeGames>>;
export type RankedGame = HomeGames["updated"][number];

// Devuelve también los juegos pendientes u ocultos: quien llama decide quién
// puede verlos con canViewGame().
export const getGame = cache(async (slug: string) => {
  const [row] = await getDb()
    .select({ game: games, author: users.username })
    .from(games)
    .innerJoin(users, eq(users.id, games.authorId))
    .where(eq(games.slug, slug));
  return row ? { ...row.game, author: row.author } : null;
});

export type Game = NonNullable<Awaited<ReturnType<typeof getGame>>>;

export async function getPublishedGame(slug: string): Promise<Game | null> {
  const game = await getGame(slug);
  return game?.moderationStatus === "PUBLISHED" ? game : null;
}

type Viewer = { id: string; role: string } | null;
export const canEditGame = (game: Pick<Game, "authorId">, viewer: Viewer) =>
  viewer !== null && (viewer.id === game.authorId || viewer.role === "ADMIN");
export const canViewGame = (game: Pick<Game, "authorId" | "moderationStatus">, viewer: Viewer) =>
  game.moderationStatus === "PUBLISHED" || canEditGame(game, viewer);

export async function getGameConnections(game: Pick<Game, "id" | "remixOfProposalId" | "sourceProposalId">) {
  const visible = eq(aiProposals.moderationStatus, "PUBLISHED");
  const columns = { id: aiProposals.id, slug: aiProposals.slug, title: aiProposals.title };
  const ids = [game.remixOfProposalId, game.sourceProposalId].filter((id) => id !== null);
  const [origins, remixes] = await Promise.all([
    ids.length > 0
      ? getDb()
          .select(columns)
          .from(aiProposals)
          .where(and(visible, inArray(aiProposals.id, ids)))
      : [],
    getDb()
      .select(columns)
      .from(aiProposals)
      .where(and(visible, eq(aiProposals.remixOfGameId, game.id))),
  ]);
  return {
    remixOf: origins.find(({ id }) => id === game.remixOfProposalId),
    source: origins.find(({ id }) => id === game.sourceProposalId),
    remixes,
  };
}
