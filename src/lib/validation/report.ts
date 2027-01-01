import { z } from "zod";
import { REPORT_REASONS, REPORT_TARGETS } from "@/lib/catalog";
import { key } from "./form";

export const MAX_REPORT_DETAILS = 500;

export const targetSchema = z.object({ type: z.enum(REPORT_TARGETS), id: z.uuid() });
export type Target = z.infer<typeof targetSchema>;

export const reportSchema = z
  .object({
    reason: z.enum(REPORT_REASONS, key("chooseOne")),
    details: z
      .string()
      .trim()
      .max(MAX_REPORT_DETAILS, key("tooLong"))
      .transform((value) => value || null),
  })
  // "Another reason" says nothing on its own.
  .refine(({ reason, details }) => reason !== "OTHER" || details, key("reportDetails"));

export const ADMIN_TABS = ["reports", "pending", "games", "hidden", "users"] as const;

const viewSchema = z.object({
  tab: z.enum(ADMIN_TABS).default("reports").catch("reports"),
  q: z.string().trim().max(100).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10_000).default(1).catch(1),
});
export type AdminView = z.infer<typeof viewSchema>;

export const parseAdminView = (params: Record<string, string | string[] | undefined>): AdminView =>
  viewSchema.parse(params);

export function adminUrl(view: Partial<AdminView>): string {
  const params = new URLSearchParams();
  if (view.tab && view.tab !== "reports") params.set("tab", view.tab);
  if (view.q) params.set("q", view.q);
  if (view.page && view.page > 1) params.set("page", String(view.page));
  return params.size > 0 ? `/admin?${params}` : "/admin";
}
