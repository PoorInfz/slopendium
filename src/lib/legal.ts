import "server-only";
import { de } from "@messages/legal/de";
import { en, type LegalTexts } from "@messages/legal/en";
import { es } from "@messages/legal/es";
import { fr } from "@messages/legal/fr";
import { pt } from "@messages/legal/pt";
import { longDate } from "./dates";
import { getEnv } from "./env";
import { format } from "./format";
import { getDictionary, getLocale } from "./i18n";
import type { Locale } from "./locales";

// Cámbiala al tocar el fondo de los textos, no al corregir una errata.
const UPDATED = new Date("2026-12-31");

export const legalTexts: Record<Locale, LegalTexts> = { en, es, pt, fr, de };

export const getLegalTexts = async (): Promise<LegalTexts> => legalTexts[await getLocale()];

// Un apartado puede llevar el nombre de la web y el de quien responde de ella.
export async function getLegalPage(name: "privacy" | "rules") {
  const { APP_NAME: app, LEGAL_NAME } = getEnv();
  const texts = await getLegalTexts();
  const { locale } = await getDictionary();
  const owner = LEGAL_NAME
    ? format(texts.owner.named, { app, name: LEGAL_NAME.replace(/([\\`*_[\]<>])/g, "\\$1") })
    : format(texts.owner.unnamed, { app });
  const page = texts[name];
  return {
    title: page.title,
    intro: format(page.intro, { app }),
    sections: page.sections.map(({ title, body }) => ({ title, body: format(body, { app, owner }) })),
    updated: format(texts.updated, { date: longDate(UPDATED, locale) }),
  };
}
