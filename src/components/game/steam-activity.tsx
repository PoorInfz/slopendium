import { Readings } from "@/components/ui/readings";
import { formatCount, longDate, timeAgo } from "@/lib/dates";
import { getDictionary } from "@/lib/i18n";
import { getSteamStats } from "@/server/steam-stats";

// Live data from Steam. Loaded separately: if Steam is slow or fails, the page doesn't wait.
export async function SteamActivity({ url }: { url: string }) {
  const [{ steam, locale }, stats] = await Promise.all([getDictionary(), getSteamStats(url)]);
  if (!stats) return null;
  const values: [string, string][] = [];
  if (stats.comingSoon) {
    values.push([steam.release, stats.releaseDate ? longDate(new Date(stats.releaseDate), locale) : steam.comingSoon]);
  }
  if (stats.playing !== null) values.push([steam.playing, formatCount(stats.playing, locale)]);
  if (stats.positive !== null) {
    values.push([steam.positive, `${stats.positive}%`], [steam.reviews, formatCount(stats.reviews, locale)]);
  }
  if (stats.lastActivityAt) values.push([steam.news, timeAgo(new Date(stats.lastActivityAt), locale)]);
  return (
    <section aria-label={steam.title} className="mx-auto mt-6 w-fit max-w-full">
      <p className="mb-2 text-center text-sm text-muted">{steam.title}</p>
      <Readings values={values} />
    </section>
  );
}
