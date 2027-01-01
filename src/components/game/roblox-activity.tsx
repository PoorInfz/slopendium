import { Readings } from "@/components/ui/readings";
import { formatCount, timeAgo } from "@/lib/dates";
import { getDictionary } from "@/lib/i18n";
import { getRobloxStats } from "@/server/roblox-stats";

// Live data from Roblox. Loaded separately: if Roblox is slow or fails, the page doesn't
// wait.
export async function RobloxActivity({ url }: { url: string }) {
  const [{ roblox, locale }, stats] = await Promise.all([getDictionary(), getRobloxStats(url)]);
  if (!stats) return null;
  return (
    <section aria-label={roblox.title} className="mx-auto mt-6 w-fit max-w-full">
      <p className="mb-2 text-center text-sm text-muted">{roblox.title}</p>
      <Readings
        values={[
          [roblox.playing, formatCount(stats.playing, locale)],
          [roblox.visits, formatCount(stats.visits, locale)],
          ...(stats.liked === null ? [] : [[roblox.liked, `${stats.liked}%`] satisfies [string, string]]),
          [roblox.updated, timeAgo(new Date(stats.lastActivityAt), locale)],
        ]}
      />
    </section>
  );
}
