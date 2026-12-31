"use client";

import { Languages } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useDictionary } from "#dictionary";
import { isLocale, LOCALE_COOKIE, LOCALES } from "@/lib/locales";

const save = (locale: string) => {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
};

// Un select normal, invisible encima del código del idioma: en el móvil abre el
// selector del sistema y con teclado funciona como cualquier otro.
export function LanguageSelect() {
  const { nav, locale } = useDictionary();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <span className="relative inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg px-2 has-focus-visible:outline-3 has-focus-visible:outline-ink">
      <Languages aria-hidden size={19} className="hidden min-[380px]:block" />
      <span aria-hidden className={`font-mono text-sm uppercase ${pending ? "opacity-50" : ""}`}>
        {locale}
      </span>
      <select
        aria-label={nav.language}
        title={nav.language}
        value={locale}
        onChange={(event) => {
          if (!isLocale(event.target.value)) return;
          save(event.target.value);
          startTransition(() => router.refresh());
        }}
        className="absolute inset-0 cursor-pointer bg-raised text-base text-ink opacity-0"
      >
        {Object.entries(LOCALES).map(([code, { name }]) => (
          <option key={code} value={code} lang={code}>
            {name}
          </option>
        ))}
      </select>
    </span>
  );
}
