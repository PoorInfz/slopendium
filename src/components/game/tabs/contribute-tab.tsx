import { useDictionary } from "#dictionary";
import Link from "next/link";
import { Suspense } from "react";
import { CopyButton } from "@/components/ui/copy-button";
import { Markdown } from "@/components/ui/markdown";
import { Panel } from "@/components/ui/panel";
import { Plate } from "@/components/ui/plate";
import { formatCount, timeAgo } from "@/lib/dates";
import { getDictionary } from "@/lib/i18n";
import { codeIn } from "@/lib/excerpt";
import { repoLinks } from "@/lib/repo-links";
import { gameUrl } from "@/lib/validation/community";
import { contributionUrl } from "@/server/game-queries";
import { getRepoStats } from "@/server/repo-stats";
import { EXTERNAL, type TabProps } from "./tab-props";

// Loaded separately: if GitHub is slow or fails, the rest of the tab doesn't wait.
async function RepoActivity({ repoUrl }: { repoUrl: string }) {
  const { contribute, locale } = await getDictionary();
  const stats = await getRepoStats(repoUrl);
  if (!stats) return null;
  const readings = [
    [contribute.stars, formatCount(stats.stars, locale)],
    [contribute.openIssues, formatCount(stats.openIssues, locale)],
    ...(stats.lastActivityAt ? [[contribute.lastActivity, timeAgo(new Date(stats.lastActivityAt), locale)]] : []),
  ];
  return (
    <>
      <dl className="screen mt-7 flex flex-wrap gap-x-12 gap-y-4 px-6 py-5">
        {readings.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="font-mono text-sm">{label}</dt>
            <dd className="font-mono text-2xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>
      {stats.starterIssues.length > 0 && (
        <div className="mt-7">
          <h3 className="mb-3 text-lg font-bold">{contribute.starterIssues}</h3>
          <ul className="grid gap-2">
            {stats.starterIssues.map((issue) => (
              <li key={issue.url}>
                <a href={issue.url} {...EXTERNAL} className="link [overflow-wrap:anywhere]">
                  {issue.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

export function ContributeTab({ game }: TabProps) {
  const dictionary = useDictionary();
  const { game: text, card, contribute } = dictionary;
  const known = repoLinks(game.repoUrl);
  const teamUrl = contributionUrl(game);
  const links = [
    { url: game.repoUrl, label: contribute.repo },
    { url: game.issuesUrl ?? known?.issues, label: text.issues },
    { url: known?.pullRequests, label: contribute.pullRequests },
    { url: game.contributingUrl, label: text.contributing },
  ].filter((link) => link.url);

  if (!game.seekingContributors && links.length === 0 && !game.localSetupMd) {
    return (
      <Plate className="p-7">
        <p className="mb-5 max-w-prose">{contribute.closed}</p>
        <Link href={gameUrl(game.slug, { tab: "feedback" })} scroll={false} className="btn btn-crew">
          {contribute.goToFeedback}
        </Link>
      </Plate>
    );
  }

  return (
    <>
      <Plate className="p-7">
        <h2 className="text-3xl">{game.seekingContributors ? text.team : text.teamClosed}</h2>
        {game.seekingContributors && (
          <>
            <p className="mt-3 mb-3 text-muted">{text.teamIntro}</p>
            <ul className="flex flex-wrap gap-2">
              {game.contributionRoles.map((role) => (
                <li
                  key={role}
                  className="flex items-center gap-2 rounded-lg border border-crew-ink px-3 py-1.5 font-semibold text-crew-ink"
                >
                  <span aria-hidden className="led led-crew" />
                  {dictionary.contributionRole[role]}
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          {teamUrl && (
            <a href={teamUrl} {...EXTERNAL} className="btn btn-crew">
              {card.joinTeam}
            </a>
          )}
          {links.map(({ url, label }) => (
            <a key={label} href={url ?? undefined} {...EXTERNAL} className="link py-1">
              {label}
            </a>
          ))}
        </div>
        {game.repoUrl && (
          <Suspense fallback={null}>
            <RepoActivity repoUrl={game.repoUrl} />
          </Suspense>
        )}
      </Plate>
      {game.localSetupMd && (
        <Panel id="run-locally" title={text.localSetup}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-muted">{contribute.copyCommands}</p>
            <CopyButton text={codeIn(game.localSetupMd)} />
          </div>
          <Markdown>{game.localSetupMd}</Markdown>
        </Panel>
      )}
    </>
  );
}
