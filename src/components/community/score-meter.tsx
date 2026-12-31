import { formatScore } from "@/lib/dates";
import { useDictionary } from "#dictionary";
import { format } from "@/lib/format";

// Nota de 1 a 5 como un vúmetro de cinco leds. El último se enciende en parte.
export function ScoreMeter({ score, size = "md" }: { score: number | null; size?: "md" | "lg" }) {
  const { reviews, locale } = useDictionary();
  const label =
    score === null
      ? reviews.noScore
      : format(reviews.outOf, {
          score: formatScore(score, locale),
        });
  return (
    <span role="img" aria-label={label} className={`meter ${size === "lg" ? "meter-lg" : ""}`}>
      {[0, 1, 2, 3, 4].map((step) => (
        <span key={step}>
          <span style={{ width: `${Math.round(Math.min(1, Math.max(0, (score ?? 0) - step)) * 100)}%` }} />
        </span>
      ))}
    </span>
  );
}
