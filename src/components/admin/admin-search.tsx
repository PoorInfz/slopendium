import { useDictionary } from "#dictionary";
import type { AdminView } from "@/lib/validation/report";

export function AdminSearch({ view, label }: { view: AdminView; label: string }) {
  const { admin } = useDictionary();
  return (
    <form action="/admin" className="mb-6 flex flex-wrap items-end gap-3">
      <input type="hidden" name="tab" value={view.tab} />
      <label className="grid min-w-56 flex-1 gap-1.5 font-semibold">
        {label}
        <input type="search" name="q" defaultValue={view.q} maxLength={100} className="input font-normal" />
      </label>
      <button type="submit" className="btn">
        {admin.searchSubmit}
      </button>
    </form>
  );
}
