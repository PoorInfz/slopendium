"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useDictionary } from "#dictionary";
import { ENGINES, GAME_STATUSES, GENRES, LICENSES, PLATFORMS } from "@/lib/catalog";
import { catalogUrl, GAME_SORTS, type GameFilters, parseFilters } from "@/lib/validation/catalog";

type SelectProps = {
  name: string;
  label: string;
  value: string | undefined;
  options: { value: string; label: string }[];
  any?: string;
};

function FilterSelect({ name, label, value, options, any }: SelectProps) {
  return (
    <label className="grid min-w-0 gap-1 text-sm font-semibold">
      {label}
      <select name={name} defaultValue={value ?? ""} className="input font-normal">
        {any && <option value="">{any}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

const options = <Code extends string>(codes: readonly Code[], labels: Record<Code, string>) =>
  codes.map((code) => ({ value: code, label: labels[code] }));

type FilterFormProps = { filters: GameFilters; tools: string[]; chips: ReactNode; canFilterSaved: boolean };

// Es un formulario GET: los filtros viven en la URL y se pueden compartir. Los
// desplegables se aplican al elegir; sin JavaScript se usa el botón.
export function FilterForm({ filters, tools, chips, canFilterSaved }: FilterFormProps) {
  const dictionary = useDictionary();
  const { catalog } = dictionary;
  const searchRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      const isTyping = event.target instanceof HTMLElement && event.target.closest("input, textarea, select");
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey || isTyping) return;
      event.preventDefault();
      searchRef.current?.focus();
    };
    document.addEventListener("keydown", focusSearch);
    return () => document.removeEventListener("keydown", focusSearch);
  }, []);

  return (
    <form
      ref={formRef}
      action="/games"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
        router.push(catalogUrl(parseFilters(values)), { scroll: false });
      }}
      onChange={(event) => {
        const field: EventTarget = event.target;
        const appliesAtOnce =
          field instanceof HTMLSelectElement || (field instanceof HTMLInputElement && field.type === "checkbox");
        if (appliesAtOnce) formRef.current?.requestSubmit();
      }}
    >
      <div className="grid gap-3 md:grid-cols-[1fr_14rem]">
        <label className="relative">
          <span className="sr-only">{catalog.search}</span>
          <Search aria-hidden size={18} className="pointer-events-none absolute top-3.5 left-3.5 text-muted" />
          <input
            ref={searchRef}
            type="search"
            name="q"
            maxLength={100}
            defaultValue={filters.q}
            placeholder={catalog.searchPlaceholder}
            title={catalog.searchHint}
            aria-keyshortcuts="/"
            className="input pl-10!"
          />
        </label>
        <label>
          <span className="sr-only">{catalog.sort}</span>
          <select name="sort" defaultValue={filters.sort} className="input">
            {options(GAME_SORTS, catalog.sorts).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls="filtros"
        onClick={() => setExpanded(!expanded)}
        className="btn mt-3 w-full lg:hidden"
      >
        <SlidersHorizontal aria-hidden size={17} />
        {catalog.filters}
      </button>
      <div id="filtros" className={expanded ? undefined : "max-lg:hidden"}>
        <FilterFields filters={filters} tools={tools} canFilterSaved={canFilterSaved} />
      </div>
      {chips}
      <noscript>
        <button type="submit" className="btn mt-3">
          {catalog.apply}
        </button>
      </noscript>
    </form>
  );
}

function FilterFields({
  filters,
  tools,
  canFilterSaved,
}: Pick<FilterFormProps, "filters" | "tools" | "canFilterSaved">) {
  const dictionary = useDictionary();
  const { catalog } = dictionary;
  const stack = filters.stack && !tools.includes(filters.stack) ? [filters.stack, ...tools] : tools;
  return (
    <div className="mt-3 grid grid-cols-2 items-end gap-3 sm:grid-cols-3 lg:grid-cols-7">
      <FilterSelect
        name="genre"
        label={catalog.genre}
        value={filters.genre}
        any={catalog.any}
        options={options(GENRES, dictionary.genre)}
      />
      <FilterSelect
        name="stack"
        label={catalog.stack}
        value={filters.stack}
        any={catalog.any}
        options={stack.map((tool) => ({ value: tool, label: tool }))}
      />
      <FilterSelect
        name="engine"
        label={catalog.engine}
        value={filters.engine}
        any={catalog.any}
        options={options(ENGINES, dictionary.engine)}
      />
      <FilterSelect
        name="license"
        label={catalog.license}
        value={filters.license}
        any={catalog.any}
        options={options(LICENSES, dictionary.license)}
      />
      <FilterSelect
        name="platform"
        label={catalog.platform}
        value={filters.platform}
        any={catalog.any}
        options={options(PLATFORMS, dictionary.platform)}
      />
      <FilterSelect
        name="status"
        label={catalog.status}
        value={filters.status}
        any={catalog.any}
        options={options(GAME_STATUSES, dictionary.gameStatus)}
      />
      <FilterSelect
        name="crypto"
        label={catalog.crypto}
        value={filters.crypto}
        any={catalog.any}
        options={[
          { value: "no", label: catalog.cryptoNo },
          { value: "yes", label: catalog.cryptoYes },
        ]}
      />
      <div className="col-span-full mt-1 flex flex-wrap gap-2.5">
        {(
          [
            ["open", catalog.openOnly],
            ["seeking", catalog.seeking],
            ...(canFilterSaved ? ([["saved", catalog.saved]] as const) : []),
          ] as const
        ).map(([name, label]) => (
          <label key={name} className="key text-sm">
            <input type="checkbox" name={name} value="1" defaultChecked={filters[name] === "1"} className="sr-only" />
            <span aria-hidden className="led" />
            {label}
          </label>
        ))}
      </div>
    </div>
  );
}
