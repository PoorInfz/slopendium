"use server";

import { reportSchema, type Target, targetSchema } from "@/lib/validation/report";
import { type ActionResult, failure, invalid, withUser } from "./action-kit";
import { createReport } from "./moderation";

export async function reportAction(target: Target, reason: string, details: string): Promise<ActionResult> {
  const parsedTarget = targetSchema.safeParse(target);
  const parsed = reportSchema.safeParse({ reason, details });
  if (!parsedTarget.success) return failure("invalid");
  if (!parsed.success) return invalid(parsed.error);

  return withUser({ name: "report", perHour: 20 }, async (user) => {
    const outcome = await createReport(user.id, parsedTarget.data, parsed.data);
    if (outcome === "gone") return failure("contentGone");
    if (outcome === "own") return failure("ownReport");
  });
}
