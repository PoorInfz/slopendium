import { z } from "zod";
import { ENGINES, GAME_STATUSES, GENRES, LICENSES, PLATFORMS } from "@/lib/catalog";

export const GAME_SORTS = [
  "recent",
  "trending",
  "updated",
  "rating",
  "popular",
  "plays",
  "retention",
  "feedback",
] as const;
export type GameSort = (typeof GAME_SORTS)[number];

// A value that doesn't exist is ignored in the URL: an old or badly copied link shows the
// catalogue instead of an error.
const filtersSchema = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
  genre: z.enum(GENRES).optional().catch(undefined),
  license: z.enum(LICENSES).optional().catch(undefined),
  engine: z.enum(ENGINES).optional().catch(undefined),
  platform: z.enum(PLATFORMS).optional().catch(undefined),
  status: z.enum(GAME_STATUSES).optional().catch(undefined),
  stack: z.string().trim().max(30).optional().catch(undefined),
  // Open source only.
  open: z.literal("1").optional().catch(undefined),
  // With or without crypto.
  crypto: z.enum(["no", "yes"]).optional().catch(undefined),
  // My saved games. Only has an effect when signed in.
  saved: z.literal("1").optional().catch(undefined),
  seeking: z.literal("1").optional().catch(undefined),
  sort: z.enum(GAME_SORTS).default("recent").catch("recent"),
  page: z.coerce.number().int().min(1).max(10_000).default(1).catch(1),
});

export type GameFilters = z.infer<typeof filtersSchema>;

export function parseFilters(params: Record<string, string | string[] | undefined>): GameFilters {
  return filtersSchema.parse(Object.fromEntries(Object.entries(params).filter(([, value]) => value !== "")));
}

export function catalogUrl(filters: Partial<GameFilters>): string {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(filters)) {
    const isDefault = (name === "sort" && value === "recent") || (name === "page" && value === 1);
    if (value !== undefined && value !== "" && !isDefault) params.set(name, String(value));
  }
  const query = params.toString();
  return query ? `/games?${query}` : "/games";
}
