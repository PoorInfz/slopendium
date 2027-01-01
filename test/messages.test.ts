import assert from "node:assert/strict";
import { test } from "node:test";
import { allDictionaries, defaultDictionary } from "@/lib/i18n";
import { legalTexts } from "@/lib/legal";
import { LOCALES } from "@/lib/locales";

type Tree = { [key: string]: string | Tree };

const flatten = (tree: Tree, prefix = ""): [string, string][] =>
  Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "string" ? [[prefix + key, value] as [string, string]] : flatten(value, `${prefix}${key}.`),
  );
const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join(" ");
const reference = flatten(defaultDictionary);

test("there's one dictionary per language and each knows which one it is", () => {
  assert.deepEqual(allDictionaries.map(({ locale }) => locale).sort(), Object.keys(LOCALES).sort());
});

for (const dictionary of allDictionaries) {
  test(`${dictionary.locale}: every text is present and keeps its placeholders`, () => {
    const texts = new Map(flatten(dictionary));
    for (const [key, original] of reference) {
      const text = texts.get(key);
      assert.ok(text?.trim(), `${key} is empty`);
      assert.equal(placeholders(text ?? ""), placeholders(original), key);
    }
    assert.equal(texts.size, reference.length);
  });
}

for (const [locale, texts] of Object.entries(legalTexts)) {
  test(`${locale}: privacy and rules have the same sections, items and placeholders`, () => {
    for (const name of ["privacy", "rules"] as const) {
      const shape = (page: (typeof texts)[typeof name]) =>
        page.sections.map(({ title, body }) => [
          Boolean(title.trim()),
          placeholders(body),
          (body.match(/^- /gm) ?? []).length,
          (body.match(/\]\([^)]+\)/g) ?? []).join(" "),
        ]);
      assert.deepEqual(shape(texts[name]), shape(legalTexts.en[name]));
    }
  });
}
