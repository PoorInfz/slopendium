import { useDictionary } from "#dictionary";
import { LogoMark } from "@/components/brand/logo";
import { getEnv } from "@/lib/env";

export function SiteFooter() {
  return (
    <footer className="bar bar-top mt-24 pt-1">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-8 text-muted sm:px-6">
        <p className="flex items-center gap-2.5 font-display text-lg font-bold text-ink">
          <LogoMark className="size-6" />
          {getEnv().APP_NAME}
        </p>
        <p>{useDictionary().footer.license}</p>
      </div>
    </footer>
  );
}
