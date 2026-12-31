import "server-only";
import { and, eq, isNull, like, or, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { games, repoStats } from "@/db/schema";
import { getEnv } from "@/lib/env";
import type { RepoStats } from "@/lib/repo-stats";

const TTL_MINUTES = 20;
const STARTER_LABEL = "good first issue";
const MAX_STARTER_ISSUES = 5;

const safeLink = z.url({ protocol: /^https?$/ });

async function readJson<T>(url: string, schema: z.ZodType<T>, headers: Record<string, string>): Promise<T> {
  const response = await fetch(url, {
    headers: { "User-Agent": "slopendium", ...headers },
    cache: "no-store",
    signal: AbortSignal.timeout(4_000),
  });
  if (!response.ok) throw new Error(`${new URL(url).host} respondió ${response.status}`);
  return schema.parse(await response.json());
}

const githubRepo = z.object({
  stargazers_count: z.number(),
  open_issues_count: z.number(),
  pushed_at: z.string().nullable(),
});
const githubIssues = z.array(z.object({ title: z.string(), html_url: safeLink, pull_request: z.unknown().optional() }));

async function readGithub(owner: string, name: string): Promise<RepoStats> {
  const { GITHUB_TOKEN } = getEnv();
  const headers = {
    Accept: "application/vnd.github+json",
    ...(GITHUB_TOKEN && { Authorization: `Bearer ${GITHUB_TOKEN}` }),
  };
  const base = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
  const [repo, issues] = await Promise.all([
    readJson(base, githubRepo, headers),
    // La API mezcla issues y pull requests: se piden de más y se filtran.
    readJson(
      `${base}/issues?state=open&per_page=20&labels=${encodeURIComponent(STARTER_LABEL)}`,
      githubIssues,
      headers,
    ),
  ]);
  return {
    stars: repo.stargazers_count,
    openIssues: repo.open_issues_count,
    lastActivityAt: repo.pushed_at,
    starterIssues: issues
      .filter((issue) => !issue.pull_request)
      .slice(0, MAX_STARTER_ISSUES)
      .map((issue) => ({ title: issue.title, url: issue.html_url })),
  };
}

const gitlabProject = z.object({
  star_count: z.number(),
  // No aparece si el proyecto tiene las tareas desactivadas.
  open_issues_count: z.number().optional(),
  last_activity_at: z.string().nullable(),
});
const gitlabIssues = z.array(z.object({ title: z.string(), web_url: safeLink }));

async function readGitlab(path: string): Promise<RepoStats> {
  const { GITLAB_URL, GITLAB_TOKEN } = getEnv();
  const headers: Record<string, string> = GITLAB_TOKEN ? { "PRIVATE-TOKEN": GITLAB_TOKEN } : {};
  const base = `${GITLAB_URL}/api/v4/projects/${encodeURIComponent(path)}`;
  const project = await readJson(base, gitlabProject, headers);
  const issues =
    project.open_issues_count === undefined
      ? []
      : await readJson(
          `${base}/issues?state=opened&per_page=${MAX_STARTER_ISSUES}&labels=${encodeURIComponent(STARTER_LABEL)}`,
          gitlabIssues,
          headers,
        );
  return {
    stars: project.star_count,
    openIssues: project.open_issues_count ?? 0,
    lastActivityAt: project.last_activity_at,
    starterIssues: issues.map((issue) => ({ title: issue.title, url: issue.web_url })),
  };
}

const forgejoRepo = z.object({
  stars_count: z.number(),
  open_issues_count: z.number(),
  updated_at: z.string().nullable(),
});

async function readCodeberg(owner: string, name: string): Promise<RepoStats> {
  const url = `https://codeberg.org/api/v1/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
  const repo = await readJson(url, forgejoRepo, {});
  return {
    stars: repo.stars_count,
    openIssues: repo.open_issues_count,
    lastActivityAt: repo.updated_at,
    starterIssues: [],
  };
}

// Solo se consultan los servicios admitidos y con direcciones que construye
// el servidor: la URL que escribe el usuario nunca se abre directamente.
function getReader(repoUrl: string): (() => Promise<RepoStats>) | null {
  const { host, pathname } = new URL(repoUrl);
  const parts = pathname
    .replace(/\.git\/?$/, "")
    .split("/")
    .filter(Boolean);
  const [owner, name] = parts;
  if (!owner || !name) return null;
  if (host === "github.com") return () => readGithub(owner, name);
  if (host === "codeberg.org") return () => readCodeberg(owner, name);
  if (host === new URL(getEnv().GITLAB_URL).host) return () => readGitlab(parts.join("/"));
  return null;
}

// Devuelve lo guardado mientras sea reciente. Si el servicio falla se sigue
// mostrando el último dato bueno y, si nunca hubo ninguno, null.
export async function getRepoStats(repoUrl: string | null): Promise<RepoStats | null> {
  const read = repoUrl && getReader(repoUrl);
  if (!repoUrl || !read) return null;
  const db = getDb();

  // Solo la petición que consigue actualizar la fecha consulta la API: las demás
  // usan lo guardado, aunque lleguen todas a la vez.
  const [claimed] = await db
    .insert(repoStats)
    .values({ repoUrl, checkedAt: new Date() })
    .onConflictDoUpdate({
      target: repoStats.repoUrl,
      set: { checkedAt: new Date() },
      setWhere: sql`${repoStats.checkedAt} < now() - make_interval(mins => ${TTL_MINUTES})`,
    })
    .returning({ data: repoStats.data });

  if (!claimed) {
    const [saved] = await db.select({ data: repoStats.data }).from(repoStats).where(eq(repoStats.repoUrl, repoUrl));
    return saved?.data ?? null;
  }
  try {
    const data = await read();
    const lastActivityAt = data.lastActivityAt ? new Date(data.lastActivityAt) : null;
    await db.update(repoStats).set({ data, lastActivityAt }).where(eq(repoStats.repoUrl, repoUrl));
    return data;
  } catch (error) {
    console.warn(`No se pudieron leer los datos de ${repoUrl}:`, error instanceof Error ? error.message : error);
    return claimed.data;
  }
}

const WATCH_EVERY_MINUTES = 10;
const RECHECK_AFTER_HOURS = 1;

// Revisa los repositorios de los juegos publicados que llevan más tiempo sin
// mirarse. Sin token, GitHub admite 60 consultas por hora y cada repositorio
// gasta dos: se revisan pocos por tanda para dejar margen a las visitas.
async function checkDueRepos(): Promise<void> {
  const { GITHUB_TOKEN, GITLAB_TOKEN, GITLAB_URL } = getEnv();
  const batch = GITHUB_TOKEN || GITLAB_TOKEN ? 40 : 3;
  const hosts = ["https://github.com/%", "https://codeberg.org/%", `${GITLAB_URL}/%`];
  const due = await getDb()
    .selectDistinct({ repoUrl: games.repoUrl, checkedAt: repoStats.checkedAt })
    .from(games)
    .leftJoin(repoStats, eq(repoStats.repoUrl, games.repoUrl))
    .where(
      and(
        eq(games.moderationStatus, "PUBLISHED"),
        or(...hosts.map((host) => like(games.repoUrl, host))),
        or(
          isNull(repoStats.checkedAt),
          sql`${repoStats.checkedAt} < now() - make_interval(hours => ${RECHECK_AFTER_HOURS})`,
        ),
      ),
    )
    .orderBy(sql`${repoStats.checkedAt} asc nulls first`)
    .limit(batch);
  // De una en una, para no abrir decenas de conexiones a la vez.
  for (const { repoUrl } of due) await getRepoStats(repoUrl);
}

export function watchRepos(): void {
  const check = () =>
    checkDueRepos().catch((error: unknown) => console.warn("No se pudieron revisar los repositorios:", error));
  setTimeout(check, 15_000).unref();
  setInterval(check, WATCH_EVERY_MINUTES * 60_000).unref();
}
