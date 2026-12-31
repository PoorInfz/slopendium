import type { Game } from "@/server/game-queries";
import { CLOSED_SOURCE } from "./catalog";
import { getEnv } from "./env";
import { defaultDictionary } from "./i18n";

// Datos de schema.org para que los buscadores entiendan la ficha.
export function gameStructuredData(game: Game): string {
  const { APP_URL } = getEnv();
  const { genre, platform } = defaultDictionary;
  const data = {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    name: game.title,
    description: game.summary,
    url: `${APP_URL}/games/${game.slug}`,
    image: `${APP_URL}${game.thumbnailUrl}`,
    datePublished: game.createdAt.toISOString(),
    dateModified: game.updatedAt.toISOString(),
    genre: game.genre.map((code) => genre[code]),
    gamePlatform: game.platforms.map((code) => platform[code]),
    applicationCategory: "Game",
    author: game.creatorX
      ? { "@type": "Person", name: `@${game.creatorX}`, url: `https://x.com/${game.creatorX}` }
      : { "@type": "Person", name: game.author, url: `${APP_URL}/u/${game.author}` },
    isAccessibleForFree: game.licenseCode === CLOSED_SOURCE ? undefined : true,
    aggregateRating:
      game.ratingsCount > 0
        ? { "@type": "AggregateRating", ratingValue: game.avgRating, ratingCount: game.ratingsCount, bestRating: 5 }
        : undefined,
  };
  // Un título con </script> no puede cerrar la etiqueta que lo contiene.
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
