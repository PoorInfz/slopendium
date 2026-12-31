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

// El idioma elegido en la cabecera. Sin elegir ninguno, inglés.
export const getLocale = cache(async (): Promise<Locale> => {
  const chosen = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(chosen) ? chosen : DEFAULT_LOCALE;
});

// En componentes sin async usa useDictionary() de "#dictionary".
export const getDictionary = cache(async (): Promise<Dictionary> => dictionaries[await getLocale()]);

// Para lo que se comparte o se guarda en caché fuera del sitio (badges, tarjetas
// para redes): no depende de quién lo pide.
export const defaultDictionary = dictionaries[DEFAULT_LOCALE];
export const allDictionaries = Object.values(dictionaries);
