import { X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { FilterForm } from "@/components/catalog/filter-form";
import { GameShelf } from "@/components/game/game-box";
import { Pagination } from "@/components/ui/pagination";
import { Plate } from "@/components/ui/plate";
import { getCurrentUser } from "@/lib/auth/session";
import { format } from "@/lib/format";
import { getDictionary } from "@/lib/i18n";
import { catalogUrl, type GameFilters, parseFilters } from "@/lib/validation/catalog";
import { getVibeTools, searchGames } from "@/server/game-queries";

export async function generateMetadata(): Promise<Metadata> {
  const { catalog } = await getDictionary();
  return { title: catalog.title, description: catalog.description, alternates: { canonical: "/games" } };
}

async function activeFilters(filters: GameFilters) {
  const { catalog, genre, license, engine, platform, gameStatus } = await getDictionary();
  const active: { name: keyof GameFilters; label: string }[] = [];
  if (filters.q) active.push({ name: "q", label: `"${filters.q}"` });
  if (filters.genre) active.push({ name: "genre", label: genre[filters.genre] });
  if (filters.stack) active.push({ name: "stack", label: filters.stack });
  if (filters.engine) active.push({ name: "engine", label: engine[filters.engine] });
  if (filters.license) active.push({ name: "license", label: license[filters.license] });
  if (filters.platform) active.push({ name: "platform", label: platform[filters.platform] });
  if (filters.status) active.push({ name: "status", label: gameStatus[filters.status] });
  if (filters.crypto)
    active.push({ name: "crypto", label: filters.crypto === "no" ? catalog.cryptoNo : catalog.cryptoYes });
  if (filters.open) active.push({ name: "open", label: catalog.openOnly });
  if (filters.saved) active.push({ name: "saved", label: catalog.saved });
  if (filters.seeking) active.push({ name: "seeking", label: catalog.seeking });
  return active;
}

export default async function CatalogPage({ searchParams }: PageProps<"/games">) {
  const { catalog } = await getDictionary();
  const filters = parseFilters(await searchParams);
  const viewer = await getCurrentUser();
  const [{ results, total, page, pages }, tools] = await Promise.all([
    searchGames(filters, viewer?.id),
    getVibeTools(),
  ]);
  const active = await activeFilters(viewer ? filters : { ...filters, saved: undefined });
  const onlySaved = active.length === 1 && active[0]?.name === "saved";

  const chips = active.length > 0 && (
    <ul className="mt-5 flex flex-wrap items-center gap-2">
      {active.map(({ name, label }) => (
        <li key={name}>
          <Link
            href={catalogUrl({ ...filters, [name]: undefined, page: 1 })}
            aria-label={format(catalog.remove, { label })}
            className="flex min-h-9 items-center gap-1.5 rounded-lg border border-field px-3.5 text-sm hover:border-ink"
          >
            {label}
            <X aria-hidden size={14} />
          </Link>
        </li>
      ))}
      <li>
        <Link href={catalogUrl({ sort: filters.sort })} className="link px-2 py-1.5 text-sm font-semibold">
          {catalog.clear}
        </Link>
      </li>
    </ul>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <h1 className="heading mb-8 text-5xl font-extrabold">{catalog.title}</h1>
      <Plate className="p-5 sm:p-6">
        <FilterForm
          key={catalogUrl(filters)}
          filters={filters}
          tools={tools}
          chips={chips}
          canFilterSaved={viewer !== null}
        />
      </Plate>
      <p role="status" className="mt-8 mb-5 text-muted">
        {total === 1 ? catalog.countOne : format(catalog.count, { count: total })}
      </p>
      {total === 0 ? (
        <p className="max-w-prose text-lg">
          {onlySaved ? catalog.savedEmpty : active.length > 0 ? catalog.empty : catalog.none}
        </p>
      ) : (
        <GameShelf games={results} priority />
      )}
      <Pagination page={page} pages={pages} href={(target) => catalogUrl({ ...filters, page: target })} />
    </div>
  );
}
