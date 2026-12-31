import { z } from "zod";
import { FEEDBACK_CATEGORIES } from "@/lib/catalog";
import { key } from "./form";
import { optionalText } from "./links";

export const REVIEW_CRITERIA = ["scoreGameplay", "scoreOriginality", "scoreArtAudio", "scoreDocs"] as const;
export type ReviewCriterion = (typeof REVIEW_CRITERIA)[number];

const score = z.number().int().min(1, key("chooseScore")).max(5, key("chooseScore"));

export const reviewSchema = z.object({
  scoreOverall: score,
  scoreGameplay: score.nullable(),
  scoreOriginality: score.nullable(),
  scoreArtAudio: score.nullable(),
  scoreDocs: score.nullable(),
  bodyMd: optionalText(5_000),
});
export type ReviewInput = z.input<typeof reviewSchema>;

export const messageSchema = z.string().trim().min(3, key("commentLength")).max(5_000, key("tooLong"));

export const newFeedbackSchema = z.object({
  category: z.enum(FEEDBACK_CATEGORIES),
  bodyMd: messageSchema,
});

export const GAME_TABS = ["overview", "feedback", "reviews", "contribute"] as const;
export type GameTab = (typeof GAME_TABS)[number];

const viewSchema = z.object({
  tab: z.enum(GAME_TABS).default("overview").catch("overview"),
  category: z.enum(FEEDBACK_CATEGORIES).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10_000).default(1).catch(1),
});
export type GameView = z.infer<typeof viewSchema>;

export const parseGameView = (params: Record<string, string | string[] | undefined>): GameView =>
  viewSchema.parse(params);

export function gameUrl(slug: string, view: Partial<GameView> = {}): string {
  const params = new URLSearchParams();
  if (view.tab && view.tab !== "overview") params.set("tab", view.tab);
  if (view.category) params.set("category", view.category);
  if (view.page && view.page > 1) params.set("page", String(view.page));
  const query = params.toString();
  return `/games/${slug}${query && `?${query}`}`;
}
