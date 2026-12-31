import assert from "node:assert/strict";
import { test } from "node:test";
import { allDictionaries, defaultDictionary } from "@/lib/i18n";
import { LOCALES } from "@/lib/locales";

type Tree = { [key: string]: string | Tree };

const flatten = (tree: Tree, prefix = ""): [string, string][] =>
  Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "string" ? [[prefix + key, value] as [string, string]] : flatten(value, `${prefix}${key}.`),
  );
const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join(" ");
const reference = flatten(defaultDictionary);

test("hay un diccionario por idioma y cada uno sabe cuál es", () => {
  assert.deepEqual(allDictionaries.map(({ locale }) => locale).sort(), Object.keys(LOCALES).sort());
});

for (const dictionary of allDictionaries) {
  test(`${dictionary.locale}: todos los textos están y conservan sus huecos`, () => {
    const texts = new Map(flatten(dictionary));
    for (const [key, original] of reference) {
      const text = texts.get(key);
      assert.ok(text?.trim(), `${key} está vacío`);
      assert.equal(placeholders(text ?? ""), placeholders(original), key);
    }
    assert.equal(texts.size, reference.length);
  });
}
