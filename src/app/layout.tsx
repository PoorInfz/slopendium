import "@fontsource-variable/bricolage-grotesque/wght.css";
import "@fontsource-variable/dm-sans/wght.css";
import "@fontsource/space-mono/400.css";
import "@fontsource/space-mono/700.css";
import "./globals.css";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { DictionaryProvider } from "@/components/dictionary-provider";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getEnv } from "@/lib/env";
import { getDictionary, getLocale } from "@/lib/i18n";
import { LOCALES } from "@/lib/locales";
import { parseTheme, THEME_COOKIE } from "@/lib/theme";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { APP_NAME, APP_URL, SITE_X } = getEnv();
  return {
    metadataBase: new URL(APP_URL),
    title: { default: APP_NAME, template: `%s | ${APP_NAME}` },
    description: (await getDictionary()).site.description,
    openGraph: { siteName: APP_NAME, locale: LOCALES[await getLocale()].openGraph, type: "website" },
    twitter: { card: "summary_large_image", site: SITE_X && `@${SITE_X}` },
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [locale, dictionary] = await Promise.all([getLocale(), getDictionary()]);
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);

  return (
    <html lang={locale} data-theme={theme}>
      <body className="flex min-h-dvh flex-col antialiased">
        <DictionaryProvider dictionary={dictionary}>
          <a
            href="#contenido"
            className="sr-only rounded-lg bg-raised px-4 py-3 font-semibold text-ink focus:not-sr-only focus:absolute focus:z-10"
          >
            {dictionary.site.skipToContent}
          </a>
          <SiteHeader theme={theme} />
          <main id="contenido" tabIndex={-1} className="flex-1 outline-none">
            {children}
          </main>
          <SiteFooter />
        </DictionaryProvider>
      </body>
    </html>
  );
}
