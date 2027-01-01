import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";
import { OAUTH_PROVIDERS } from "@/lib/catalog";
import { cookieOptions } from "./session";

const COOKIE = "sl_oauth";

const attemptSchema = z.object({
  provider: z.enum(OAUTH_PROVIDERS),
  state: z.string().min(20),
  verifier: z.string().min(43),
  next: z.string(),
  // Present when connecting the provider to an account that's already signed in.
  linkUserId: z.uuid().optional(),
});

export type OAuthAttempt = z.infer<typeof attemptSchema>;

export async function saveAttempt(attempt: OAuthAttempt): Promise<void> {
  (await cookies()).set(COOKIE, JSON.stringify(attempt), { ...cookieOptions(), path: "/api/auth", maxAge: 600 });
}

// Each attempt works only once.
export async function takeAttempt(): Promise<OAuthAttempt | null> {
  const jar = await cookies();
  const raw = jar.get(COOKIE)?.value;
  jar.set(COOKIE, "", { ...cookieOptions(), path: "/api/auth", maxAge: 0 });
  if (!raw) return null;
  try {
    return attemptSchema.parse(JSON.parse(raw));
  } catch {
    return null;
  }
}
