"use client";

import { Moon, Sun } from "lucide-react";
import { useState } from "react";
import { useDictionary } from "#dictionary";
import { type Theme, THEME_COOKIE } from "@/lib/theme";

// El tema se guarda en una cookie para que el servidor lo aplique en el primer
// render y la página no parpadee al cargar.
function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;
}

export function ThemeToggle({ initialTheme }: { initialTheme: Theme }) {
  const dictionary = useDictionary();
  const [theme, setTheme] = useState(initialTheme);
  const next: Theme = theme === "dark" ? "light" : "dark";
  const label = next === "light" ? dictionary.theme.toLight : dictionary.theme.toDark;
  const Icon = next === "light" ? Sun : Moon;

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="grid size-11 shrink-0 place-items-center"
      onClick={() => {
        applyTheme(next);
        setTheme(next);
      }}
    >
      <Icon aria-hidden size={20} />
    </button>
  );
}
