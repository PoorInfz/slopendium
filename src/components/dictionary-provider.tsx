"use client";

import { createContext, type ReactNode, use } from "react";
import type { Dictionary } from "@/lib/i18n";

const DictionaryContext = createContext<Dictionary | null>(null);

export function DictionaryProvider({ dictionary, children }: { dictionary: Dictionary; children: ReactNode }) {
  return <DictionaryContext value={dictionary}>{children}</DictionaryContext>;
}

export function useDictionary(): Dictionary {
  const dictionary = use(DictionaryContext);
  if (!dictionary) throw new Error("useDictionary necesita un DictionaryProvider");
  return dictionary;
}
