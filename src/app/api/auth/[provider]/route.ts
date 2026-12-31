import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { authorizationUrl, parseProvider } from "@/lib/auth/oauth";
import { saveAttempt } from "@/lib/auth/oauth-cookie";
import { safePath } from "@/lib/auth/safe-path";
import { getCurrentUser } from "@/lib/auth/session";
import { getEnv } from "@/lib/env";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export async function GET(request: Request, context: RouteContext<"/api/auth/[provider]">) {
  const provider = parseProvider((await context.params).provider);
  if (!provider) return NextResponse.redirect(`${getEnv().APP_URL}/login?error=oauthUnavailable`);

  if (!(await rateLimit(`oauth:${await clientIp()}`, 30, 15)).allowed) {
    return NextResponse.redirect(`${getEnv().APP_URL}/login?error=oauthLimited`);
  }

  const user = await getCurrentUser();
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  await saveAttempt({
    provider,
    state,
    verifier,
    next: safePath(new URL(request.url).searchParams.get("next")),
    linkUserId: user?.id,
  });
  return NextResponse.redirect(authorizationUrl(provider, state, verifier));
}
