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
  if (!response.ok) throw new Error(`${new URL(url).host} responded with ${response.status}`);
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
    // The API mixes issues and pull requests: extra ones are requested and then filtered.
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
  // Not present if the project has issues turned off.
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

// Only supported services are queried, with addresses built by the server: the URL typed by
// the user is never opened directly.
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

// Returns what's stored while it's recent. If the service fails, the last good data is
// still shown and, if there never was any, null.
export async function getRepoStats(repoUrl: string | null): Promise<RepoStats | null> {
  const read = repoUrl && getReader(repoUrl);
  if (!repoUrl || !read) return null;
  const db = getDb();

  // Only the request that manages to update the date queries the API: the rest use what's
  // stored, even if they all arrive at once.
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
    console.warn(`Could not read the data of ${repoUrl}:`, error instanceof Error ? error.message : error);
    return claimed.data;
  }
}

const WATCH_EVERY_MINUTES = 10;
const RECHECK_AFTER_HOURS = 1;

// Checks the repositories of published games that have gone longest without a look. Without
// a token, GitHub allows 60 requests an hour and each repository takes two: only a few are
// checked per batch, to leave room for visits.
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
  // One at a time, so as not to open dozens of connections at once.
  for (const { repoUrl } of due) await getRepoStats(repoUrl);
}

export function watchRepos(): void {
  const check = () =>
    checkDueRepos().catch((error: unknown) => console.warn("Could not check the repositories:", error));
  setTimeout(check, 15_000).unref();
  setInterval(check, WATCH_EVERY_MINUTES * 60_000).unref();
}
