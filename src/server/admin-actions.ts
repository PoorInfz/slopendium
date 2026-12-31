"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { CurrentUser } from "@/lib/auth/session";
import { resetUrl } from "@/lib/auth/tokens";
import { getEnv } from "@/lib/env";
import { type Target, targetSchema } from "@/lib/validation/report";
import { createPasswordReset } from "./account-security";
import { type ActionResult, failure, withUser } from "./action-kit";
import { closeReports, findItem, getRole, setFeatured, setHidden } from "./moderation";

// El panel no se enseña a quien no administra, pero las acciones se pueden
// llamar sin él: el permiso se comprueba aquí en cada una.
async function withAdmin(action: (admin: CurrentUser) => Promise<ActionResult | void>): Promise<ActionResult> {
  return withUser({ name: "admin", perHour: 1000 }, async (user) => {
    if (user.role !== "ADMIN") return failure("forbidden");
    const result = await action(user);
    revalidatePath("/admin");
    return result;
  });
}

export async function setHiddenAction(target: Target, isHidden: boolean): Promise<ActionResult> {
  const parsed = targetSchema.safeParse(target);
  if (!parsed.success) return failure("invalid");
  return withAdmin(async (admin) => {
    if (!(await findItem(parsed.data))) return failure("contentGone");
    await setHidden(parsed.data, z.boolean().parse(isHidden));
    // Ocultarlo ya es responder a quien lo reportó.
    if (isHidden) await closeReports(admin.id, parsed.data, "RESOLVED");
  });
}

export async function dismissReportsAction(target: Target): Promise<ActionResult> {
  const parsed = targetSchema.safeParse(target);
  if (!parsed.success) return failure("invalid");
  return withAdmin((admin) => closeReports(admin.id, parsed.data, "DISMISSED"));
}

export async function setFeaturedAction(gameId: string, isFeatured: boolean): Promise<ActionResult> {
  return withAdmin(async () => {
    const isUpdated = await setFeatured(z.uuid().parse(gameId), z.boolean().parse(isFeatured));
    if (!isUpdated) return failure("featuredHidden");
  });
}

// El enlace no se guarda: solo se ve ahora, para enviárselo a quien lo ha pedido.
export async function createResetLinkAction(userId: string): Promise<ActionResult & { url?: string }> {
  let url: string | undefined;
  const result = await withAdmin(async () => {
    const id = z.uuid().parse(userId);
    const role = await getRole(id);
    if (!role) return failure("contentGone");
    // Nadie del panel puede entrar en la cuenta de otra persona que también administra.
    if (role === "ADMIN") return failure("forbidden");
    url = resetUrl(getEnv().APP_URL, await createPasswordReset(id));
  });
  return { ...result, url };
}
