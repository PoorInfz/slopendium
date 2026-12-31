const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["week", 604_800],
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
];

export function timeAgo(date: Date, locale: string, now = new Date()): string {
  const seconds = Math.round((date.getTime() - now.getTime()) / 1000);
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const [unit, size] = UNITS.find(([, length]) => Math.abs(seconds) >= length) ?? ["second", 1];
  return unit === "second" ? formatter.format(0, "second") : formatter.format(Math.round(seconds / size), unit);
}

export const longDate = (date: Date, locale: string): string =>
  new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(date);

export const formatCount = (value: number, locale: string): string =>
  new Intl.NumberFormat(locale, { useGrouping: "always" }).format(value);

export const formatScore = (value: number, locale: string, minimumFractionDigits = 0): string =>
  new Intl.NumberFormat(locale, { minimumFractionDigits, maximumFractionDigits: 1 }).format(value);
