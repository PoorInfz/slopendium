import "server-only";
import { de } from "@messages/de";
import { type Dictionary, en } from "@messages/en";
import { es } from "@messages/es";
import { fr } from "@messages/fr";
import { pt } from "@messages/pt";
import { cookies } from "next/headers";
import { cache } from "react";
import { DEFAULT_LOCALE, isLocale, type Locale, LOCALE_COOKIE } from "./locales";

const dictionaries: Record<Locale, Dictionary> = { en, es, pt, fr, de };

export type { Dictionary };
export type ErrorKey = keyof Dictionary["errors"];

// The language chosen in the header. English if none was chosen.
export const getLocale = cache(async (): Promise<Locale> => {
  const chosen = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(chosen) ? chosen : DEFAULT_LOCALE;
});

// In components that aren't async, use useDictionary() from "#dictionary".
export const getDictionary = cache(async (): Promise<Dictionary> => dictionaries[await getLocale()]);

// For what's shared or cached outside the site (badges, social cards): it doesn't depend on
// who asks for it.
export const defaultDictionary = dictionaries[DEFAULT_LOCALE];
export const allDictionaries = Object.values(dictionaries);
