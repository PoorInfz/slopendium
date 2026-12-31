export type Theme = "dark" | "light";
export const THEME_COOKIE = "sl_theme";

export function parseTheme(value: string | undefined): Theme {
  return value === "light" ? "light" : "dark";
}
