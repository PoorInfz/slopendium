import { use } from "react";
import { type Dictionary, getDictionary } from "@/lib/i18n";

// Server version of useDictionary(). package.json picks this one or the one in
// dictionary-provider.tsx depending on where the component renders, so the same cassette or
// box works both on a page and in a form preview.
export const useDictionary = (): Dictionary => use(getDictionary());
