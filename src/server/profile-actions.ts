"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { format } from "@/lib/format";
import { getDictionary } from "@/lib/i18n";
import { rateLimit } from "@/lib/rate-limit";
import { type FieldErrors, toFieldErrors } from "@/lib/validation/form";
import { PROFILE_FIELDS, type ProfileInput, profileSchema } from "@/lib/validation/profile";

export type ProfileState = { values: ProfileInput; saved?: boolean; fieldErrors?: FieldErrors; message?: string };

export async function saveProfileAction(_previous: ProfileState, data: FormData): Promise<ProfileState> {
  const { errors } = await getDictionary();
  const values = Object.fromEntries(
    PROFILE_FIELDS.map((name) => [name, String(data.get(name) ?? "").slice(0, 2_000)]),
  ) as ProfileInput;
  const user = await getCurrentUser();
  if (!user) return { values, message: errors.sessionExpired };

  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return { values, fieldErrors: toFieldErrors(parsed.error) };
  const limit = await rateLimit(`profile:${user.id}`, 30, 60);
  if (!limit.allowed) return { values, message: format(errors.rateLimited, { minutes: limit.retryAfterMinutes }) };

  const { bio, xHandle, ...links } = parsed.data;
  const socialLinks = Object.fromEntries(Object.entries(links).filter(([, url]) => url !== null));
  await getDb().update(users).set({ bio, xHandle, socialLinks }).where(eq(users.id, user.id));
  revalidatePath("/settings");
  return { values: { ...values, xHandle: xHandle ?? "" }, saved: true };
}
