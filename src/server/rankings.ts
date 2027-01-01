import "server-only";
import { sql } from "drizzle-orm";

// Ranking formulas. Used inside queries on "games", whose columns are written in full so
// they aren't mistaken for those of each subquery.

const WINDOW_DAYS = 14;
// At this rate, what happened three days ago weighs half as much as today.
const DECAY = Math.LN2 / 3;

// Trending: what happened in the last two weeks, weighing more the more recent it is. What
// the author does themselves doesn't count. Plays go through a logarithm so a very popular
// game doesn't crush the rest.
export const trendingScore = sql<number>`(
  (
    select coalesce(sum(weight * exp(-${DECAY}::float8 * extract(epoch from now() - happened_at) / 86400)), 0)
    from (
      select 3 as weight, v.created_at as happened_at from game_upvotes v
        where v.game_id = "games"."id" and v.user_id <> "games"."author_id"
      union all
      select 2, f.created_at from game_favorites f
        where f.game_id = "games"."id" and f.user_id <> "games"."author_id"
      union all
      select 4, r.created_at from game_reviews r where r.game_id = "games"."id" and not r.is_hidden
      union all
      select 2, max(c.created_at) from game_feedback c
        where c.game_id = "games"."id" and c.author_id <> "games"."author_id"
          and c.deleted_at is null and not c.is_hidden
        group by c.author_id
    ) events
    where happened_at > now() - make_interval(days => ${WINDOW_DAYS})
  ) + 5 * ln(1 + (
    select coalesce(sum(d.plays * exp(-${DECAY}::float8 * (current_date - d.day))), 0) from game_play_days d
    where d.game_id = "games"."id" and d.day > current_date - ${WINDOW_DAYS}::int
  ))
)`.mapWith(Number);

// Outside the page, a game can change in its repository, on Roblox or on Steam.
const statsOfGame = sql`repo_stats s where s.repo_url in ("games"."repo_url", "games"."demo_url", "games"."steam_url")`;
const activityAt = sql`(select max(s.last_activity_at) from ${statsOfGame})`;

// Latest change, on the page, in the repository, on Roblox or on Steam. greatest() ignores nulls.
export const lastChangeAt = sql<Date>`greatest("games"."updated_at", ${activityAt})`.mapWith(
  (value: string) => new Date(value),
);
// Where that change was.
export const changedIn = sql<"page" | "repo" | "roblox" | "steam">`coalesce((
  select case s.repo_url when "games"."steam_url" then 'steam' when "games"."repo_url" then 'repo' else 'roblox' end
  from ${statsOfGame} and s.last_activity_at > "games"."updated_at"
  order by s.last_activity_at desc
  limit 1
), 'page')`;
// Publishing a game doesn't count as updating it.
export const changedSincePublished = sql`${lastChangeAt} > "games"."created_at" + interval '1 hour'`;

export const MIN_PLAYERS = 5;

// Retention: of those who first played before today, how many came back another day. Anyone
// who started today hasn't had a chance to come back yet.
const players = (measure: ReturnType<typeof sql>) => sql`(
  select ${measure} from game_players p
  where p.game_id = "games"."id" and p.user_id <> "games"."author_id" and p.first_day < current_date
)`;
const returned = sql`count(*) filter (where p.days_played > 1)`;

export const hasEnoughPlayers = sql`${players(sql`count(*)`)} >= ${MIN_PLAYERS}`;
export const retentionRate = sql<number>`${players(sql`${returned}::float8 / nullif(count(*), 0)`)}`.mapWith(Number);

// Sorted by the Wilson lower bound (95%): with few players, a perfect percentage is worth
// less than a very good one with many.
const Z = 1.96;
const share = sql`(${returned}::float8 / count(*))`;
export const retentionScore = sql<number>`${players(sql`
  case when count(*) >= ${MIN_PLAYERS} then
    (${share} + ${(Z * Z) / 2}::float8 / count(*)
      - ${Z}::float8 * sqrt((${share} * (1 - ${share}) + ${(Z * Z) / 4}::float8 / count(*)) / count(*)))
    / (1 + ${Z * Z}::float8 / count(*))
  end`)}`;
