import { z } from "zod";
import { AI_FOCUSES, COLLABORATOR_ROLES, GENRES, PROPOSAL_COMMENT_CATEGORIES, PROPOSAL_STATUSES } from "@/lib/catalog";
import { messageSchema } from "./community";
import { key } from "./form";
import { optionalText, optionalUrl } from "./links";

export const MAX_PITCH = 280;

const unique = <Value>(values: Value[]) => [...new Set(values)];
const longText = z.string().trim().min(20, key("gddLength")).max(20_000, key("tooLong"));

export const proposalSchema = z.object({
  title: z.string().trim().min(2, key("titleLength")).max(60, key("titleLength")),
  pitch: z.string().trim().min(10, key("pitchLength")).max(MAX_PITCH, key("pitchLength")),
  targetAudience: optionalText(200),
  genre: z.array(z.enum(GENRES)).min(1, key("chooseOne")).max(3, key("chooseThree")).transform(unique),
  aiFocus: z.array(z.enum(AI_FOCUSES)).min(1, key("chooseOne")).transform(unique),
  status: z.enum(PROPOSAL_STATUSES, key("chooseOne")),

  gddCoreLoopMd: longText,
  gddMechanicsMd: longText,
  gddVisualStyleMd: optionalText(20_000),
  gddArchitectureMd: optionalText(20_000),

  seedPromptsMd: optionalText(20_000),
  repoUrl: optionalUrl,
  prototypeUrl: optionalUrl,
  boardUrl: optionalUrl,
  discordUrl: optionalUrl,
  remixOfGameId: z.union([z.uuid(), z.literal("").transform(() => null)]),
});
export type ProposalInput = z.input<typeof proposalSchema>;
export type ProposalData = z.output<typeof proposalSchema>;

export const PROPOSAL_STEPS = [
  { id: "idea", fields: ["title", "pitch", "targetAudience", "genre", "aiFocus", "status"] },
  { id: "design", fields: ["gddCoreLoopMd", "gddMechanicsMd", "gddVisualStyleMd", "gddArchitectureMd"] },
  { id: "prompts", fields: ["seedPromptsMd", "repoUrl", "prototypeUrl", "boardUrl", "discordUrl", "remixOfGameId"] },
] as const satisfies { id: string; fields: (keyof ProposalInput)[] }[];

export const newCommentSchema = z.object({ category: z.enum(PROPOSAL_COMMENT_CATEGORIES), bodyMd: messageSchema });

export const joinSchema = z.object({
  role: z.enum(COLLABORATOR_ROLES, key("chooseOne")),
  note: z
    .string()
    .trim()
    .max(300, key("noteLength"))
    .transform((value) => value || null),
});

// --- Direcciones -----------------------------------------------------------

export const LAB_VIEWS = ["trending", "votes", "team", "recent"] as const;
export type LabView = (typeof LAB_VIEWS)[number];

const labFiltersSchema = z.object({
  view: z.enum(LAB_VIEWS).default("trending").catch("trending"),
  focus: z.enum(AI_FOCUSES).optional().catch(undefined),
  genre: z.enum(GENRES).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10_000).default(1).catch(1),
});
export type LabFilters = z.infer<typeof labFiltersSchema>;

export const PROPOSAL_TABS = ["design", "comments", "team"] as const;
const proposalViewSchema = z.object({
  tab: z.enum(PROPOSAL_TABS).default("design").catch("design"),
  category: z.enum(PROPOSAL_COMMENT_CATEGORIES).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10_000).default(1).catch(1),
});
export type ProposalView = z.infer<typeof proposalViewSchema>;

type SearchParams = Record<string, string | string[] | undefined>;
export const parseLabFilters = (params: SearchParams): LabFilters => labFiltersSchema.parse(params);
export const parseProposalView = (params: SearchParams): ProposalView => proposalViewSchema.parse(params);

// Los valores por defecto no se escriben en la dirección.
const buildUrl = (path: string, values: Record<string, string | number | undefined>, defaults: string[]) => {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(values)) {
    if (value !== undefined && value !== "" && value !== 1 && !defaults.includes(String(value))) {
      params.set(name, String(value));
    }
  }
  const query = params.toString();
  return path + (query && `?${query}`);
};

export const labUrl = (filters: Partial<LabFilters>) => buildUrl("/ai-lab", filters, ["trending"]);
export const proposalUrl = (slug: string, view: Partial<ProposalView> = {}) =>
  buildUrl(`/ai-lab/${slug}`, view, ["design"]);
