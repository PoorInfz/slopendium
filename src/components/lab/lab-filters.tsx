"use client";

import { useRouter } from "next/navigation";
import { useDictionary } from "#dictionary";
import { AI_FOCUSES, GENRES } from "@/lib/catalog";
import { type LabFilters, labUrl, parseLabFilters } from "@/lib/validation/proposal";

export function LabFilterForm({ filters }: { filters: LabFilters }) {
  const { lab, catalog, aiFocus, genre } = useDictionary();
  const router = useRouter();
  const selects = [
    { name: "focus", label: lab.focus, value: filters.focus, options: AI_FOCUSES.map((code) => [code, aiFocus[code]]) },
    { name: "genre", label: catalog.genre, value: filters.genre, options: GENRES.map((code) => [code, genre[code]]) },
  ];
  return (
    <form
      action="/ai-lab"
      className="flex flex-wrap items-end gap-4"
      onChange={(event) => {
        const values = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
        router.push(labUrl(parseLabFilters(values)), { scroll: false });
      }}
    >
      <input type="hidden" name="view" value={filters.view} />
      {selects.map(({ name, label, value, options }) => (
        <label key={name} className="grid min-w-44 flex-1 gap-1 text-sm font-semibold">
          {label}
          <select name={name} defaultValue={value ?? ""} className="input font-normal">
            <option value="">{catalog.any}</option>
            {options.map(([code, text]) => (
              <option key={code} value={code}>
                {text}
              </option>
            ))}
          </select>
        </label>
      ))}
      <noscript>
        <button type="submit" className="btn">
          {catalog.apply}
        </button>
      </noscript>
    </form>
  );
}
