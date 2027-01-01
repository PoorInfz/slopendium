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

// Change it when the substance of the texts changes, not when fixing a typo.
const UPDATED = new Date("2027-01-01");

export const legalTexts: Record<Locale, LegalTexts> = { en, es, pt, fr, de };

export const getLegalTexts = async (): Promise<LegalTexts> => legalTexts[await getLocale()];

// A section can include the site's name and that of whoever is responsible for it.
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
