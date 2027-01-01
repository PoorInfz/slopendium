import { LogOut } from "lucide-react";
import Link from "next/link";
import { LogoMark, PadGlyph } from "@/components/brand/logo";
import { getCurrentUser } from "@/lib/auth/session";
import { getEnv } from "@/lib/env";
import { format } from "@/lib/format";
import { getDictionary } from "@/lib/i18n";
import type { Theme } from "@/lib/theme";
import { logoutAction } from "@/server/auth-actions";
import { LanguageSelect } from "./language-select";
import { NavLink } from "./nav-link";
import { SiteXLink } from "./site-x-link";
import { ThemeToggle } from "./theme-toggle";

export async function SiteHeader({ theme }: { theme: Theme }) {
  const { nav } = await getDictionary();
  const user = await getCurrentUser();
  const isAdmin = user?.role === "ADMIN";

  return (
    <header className="bar pb-1">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 px-4 pt-3 sm:gap-x-6 sm:px-6 lg:flex-nowrap lg:py-3">
        <Link href="/" className="flex shrink-0 items-center gap-1.5 min-[360px]:gap-2 sm:gap-2.5">
          <LogoMark className="size-6 min-[360px]:size-7 sm:size-8" />
          <span className="font-display text-[0.95rem] leading-none min-[360px]:text-lg min-[380px]:text-xl sm:text-2xl font-extrabold tracking-tight">
            {getEnv().APP_NAME}
          </span>
        </Link>
        <nav aria-label={nav.label} className="order-last w-full lg:order-none lg:mr-auto lg:w-auto">
          <ul
            className={`flex items-center gap-x-2 py-1.5 text-[0.88rem] font-medium whitespace-nowrap min-[360px]:text-[0.92rem] sm:gap-x-6 sm:text-base ${isAdmin ? "min-[380px]:gap-x-2.5" : "min-[360px]:gap-x-3 min-[380px]:gap-x-4 min-[380px]:text-base"}`}
          >
            <li>
              <NavLink href="/games" section="/games">
                {nav.games}
              </NavLink>
            </li>
            <li>
              <NavLink href="/ai-lab" section="/ai-lab">
                {nav.lab}
              </NavLink>
            </li>
            {isAdmin && (
              <li>
                <NavLink href="/admin" section="/admin">
                  {nav.admin}
                </NavLink>
              </li>
            )}
            {/* On phones it goes in this row: on top it would leave no room for the username.
                Administrators have one more link, and on the narrowest screens it no longer fits. */}
            <li className={`ml-auto lg:hidden ${isAdmin ? "max-[379px]:hidden" : ""}`}>
              <SiteXLink className="grid h-10 w-6 place-items-center sm:w-11" />
            </li>
            <li className={`lg:hidden ${isAdmin ? "max-[379px]:ml-auto" : ""}`}>
              <Link href="/submit" className="inline-flex items-center gap-1.5 py-2 font-semibold text-play-ink">
                <PadGlyph id="plus" className="size-3.5" />
                {nav.submitShort}
              </Link>
            </li>
          </ul>
        </nav>
        <div className="flex min-w-0 flex-1 items-center justify-end font-medium sm:gap-3 lg:flex-none">
          <SiteXLink className="hidden size-11 shrink-0 place-items-center lg:grid" />
          <LanguageSelect />
          <ThemeToggle initialTheme={theme} />
          {user ? (
            <>
              <Link
                href={`/u/${user.username}`}
                aria-label={format(nav.profile, { username: user.username })}
                className="min-w-0 max-w-28 truncate px-1 py-2 underline-offset-4 hover:underline sm:max-w-40 lg:max-w-28 xl:max-w-40"
              >
                {user.username}
              </Link>
              <form action={logoutAction}>
                <button
                  type="submit"
                  aria-label={nav.logout}
                  title={nav.logout}
                  className="grid size-11 shrink-0 place-items-center"
                >
                  <LogOut aria-hidden size={19} />
                </button>
              </form>
            </>
          ) : (
            <Link href="/login" className="px-1 py-2 underline-offset-4 hover:underline">
              {nav.login}
            </Link>
          )}
          <Link href="/submit" className="btn btn-play mb-1 hidden lg:inline-flex">
            <span className="xl:hidden">{nav.submitShort}</span>
            <span className="hidden xl:inline">{nav.submit}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
