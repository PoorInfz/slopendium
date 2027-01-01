// The site's languages, each named in its own language. To add another one: put it here,
// create messages/xx.ts and register it in src/lib/i18n.ts.
export const LOCALES = {
  en: { name: "English", openGraph: "en_US" },
  es: { name: "Español", openGraph: "es_ES" },
  pt: { name: "Português", openGraph: "pt_BR" },
  fr: { name: "Français", openGraph: "fr_FR" },
  de: { name: "Deutsch", openGraph: "de_DE" },
} as const;

export type Locale = keyof typeof LOCALES;
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "sl_lang";

export const isLocale = (value: unknown): value is Locale => typeof value === "string" && Object.hasOwn(LOCALES, value);
