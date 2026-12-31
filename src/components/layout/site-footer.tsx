import { useDictionary } from "#dictionary";
import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";
import { getEnv } from "@/lib/env";
import { SiteXLink } from "./site-x-link";

const PAGES = ["privacy", "rules", "contact"] as const;

export function SiteFooter() {
  const { footer } = useDictionary();
  const { APP_NAME, SITE_X } = getEnv();
  return (
    <footer className="bar bar-top mt-24 pt-1">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-8 text-muted sm:px-6">
        <p className="flex items-center gap-2.5 font-display text-lg font-bold text-ink">
          <LogoMark className="size-6" />
          {APP_NAME}
        </p>
        <nav aria-label={footer.nav}>
          <ul className="flex flex-wrap gap-x-6">
            {PAGES.map((page) => (
              <li key={page}>
                <Link href={`/${page}`} className="link inline-block py-1.5">
                  {footer[page]}
                </Link>
              </li>
            ))}
            {SITE_X && (
              <li>
                <SiteXLink showHandle className="link inline-flex items-center gap-1.5 py-1.5" />
              </li>
            )}
          </ul>
        </nav>
        <p className="w-full text-sm">{footer.license}</p>
      </div>
    </footer>
  );
}
