import "server-only";
import { sql } from "drizzle-orm";

// Fórmulas de los rankings. Se usan dentro de consultas sobre "games", cuya
// columna se nombra entera para no confundirla con las de cada subconsulta.

const WINDOW_DAYS = 14;
// Con esta tasa, lo que pasó hace tres días pesa la mitad que lo de hoy.
const DECAY = Math.LN2 / 3;

// Tendencia: lo ocurrido en las dos últimas semanas, con más peso cuanto más
// reciente. Lo que hace el propio autor no suma. Las partidas entran con un
// logaritmo para que un juego muy jugado no aplaste a los demás.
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

const repoActivityAt = sql`(select s.last_activity_at from repo_stats s where s.repo_url = "games"."repo_url")`;

// Último cambio, en la ficha o en el repositorio. greatest() ignora los nulos.
export const lastChangeAt = sql<Date>`greatest("games"."updated_at", ${repoActivityAt})`.mapWith(
  (value: string) => new Date(value),
);
export const changedInRepo = sql<boolean>`coalesce(${repoActivityAt} > "games"."updated_at", false)`;
// Publicar un juego no cuenta como actualizarlo.
export const changedSincePublished = sql`${lastChangeAt} > "games"."created_at" + interval '1 hour'`;

export const MIN_PLAYERS = 5;

// Retención: de quienes jugaron por primera vez antes de hoy, cuántos han vuelto
// otro día. Quien ha empezado hoy todavía no ha tenido ocasión de volver.
const players = (measure: ReturnType<typeof sql>) => sql`(
  select ${measure} from game_players p
  where p.game_id = "games"."id" and p.user_id <> "games"."author_id" and p.first_day < current_date
)`;
const returned = sql`count(*) filter (where p.days_played > 1)`;

export const hasEnoughPlayers = sql`${players(sql`count(*)`)} >= ${MIN_PLAYERS}`;
export const retentionRate = sql<number>`${players(sql`${returned}::float8 / nullif(count(*), 0)`)}`.mapWith(Number);

// Se ordena por el límite inferior de Wilson (95 %): con pocos jugadores, un
// porcentaje perfecto vale menos que uno muy bueno con muchos.
const Z = 1.96;
const share = sql`(${returned}::float8 / count(*))`;
export const retentionScore = sql<number>`${players(sql`
  case when count(*) >= ${MIN_PLAYERS} then
    (${share} + ${(Z * Z) / 2}::float8 / count(*)
      - ${Z}::float8 * sqrt((${share} * (1 - ${share}) + ${(Z * Z) / 4}::float8 / count(*)) / count(*)))
    / (1 + ${Z * Z}::float8 / count(*))
  end`)}`;
