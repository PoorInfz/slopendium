import { NextResponse } from "next/server";
import { exchangeCode, type OAuthProfile, parseProvider } from "@/lib/auth/oauth";
import { takeAttempt } from "@/lib/auth/oauth-cookie";
import { createSession, getCurrentUser } from "@/lib/auth/session";
import { getEnv } from "@/lib/env";
import type { ErrorKey } from "@/lib/i18n";
import { linkAccount, signInWithProfile } from "@/server/oauth-accounts";

export async function GET(request: Request, context: RouteContext<"/api/auth/[provider]/callback">) {
  const { APP_URL } = getEnv();
  const attempt = await takeAttempt();
  const failure = (error: ErrorKey) =>
    NextResponse.redirect(`${APP_URL}${attempt?.linkUserId ? "/settings" : "/login"}?error=${error}`);

  const provider = parseProvider((await context.params).provider);
  if (!provider) return failure("oauthUnavailable");

  const params = new URL(request.url).searchParams;
  const code = params.get("code");
  if (!attempt || attempt.provider !== provider || params.get("state") !== attempt.state || !code) {
    return failure("oauthCancelled");
  }

  let profile: OAuthProfile;
  try {
    profile = await exchangeCode(provider, code, attempt.verifier);
  } catch (error) {
    console.error(`Falló el acceso con ${provider}:`, error);
    return failure("oauthFailed");
  }

  if (attempt.linkUserId) {
    const user = await getCurrentUser();
    if (user?.id !== attempt.linkUserId) return failure("oauthCancelled");
    const result = await linkAccount(user.id, provider, profile);
    return result.ok ? NextResponse.redirect(`${APP_URL}/settings?linked=${provider}`) : failure(result.error);
  }

  const result = await signInWithProfile(provider, profile);
  if (!result.ok) return failure(result.error);
  await createSession(result.userId);
  return NextResponse.redirect(`${APP_URL}${attempt.next}`);
}
