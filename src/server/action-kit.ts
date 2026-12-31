import "server-only";
import type { getDb } from "@/db";
import { type CurrentUser, getCurrentUser } from "@/lib/auth/session";
import { format } from "@/lib/format";
import { type ErrorKey, getDictionary } from "@/lib/i18n";
import { rateLimit } from "@/lib/rate-limit";

export type ActionResult = { ok: true } | { ok: false; message: string };
export type Transaction = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];
export type Limit = { name: string; perHour: number };

export const failure = async (key: ErrorKey, values: Record<string, string | number> = {}): Promise<ActionResult> => ({
  ok: false,
  message: format((await getDictionary()).errors[key], values),
});

// Los esquemas usan claves de messages/*.errors como mensaje.
export const invalid = (error: { issues: { message: string }[] }): Promise<ActionResult> =>
  failure((error.issues[0]?.message ?? "invalid") as ErrorKey);

// Sesión iniciada y dentro del límite de acciones por hora.
export async function withUser(
  limit: Limit,
  action: (user: CurrentUser) => Promise<ActionResult | void>,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return failure("sessionExpired");
  const allowance = await rateLimit(`${limit.name}:${user.id}`, limit.perHour, 60);
  if (!allowance.allowed) return failure("rateLimited", { minutes: allowance.retryAfterMinutes });
  return (await action(user)) ?? { ok: true };
}
