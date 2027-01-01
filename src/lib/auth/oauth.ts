import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";
import { OAUTH_PROVIDERS, type OAuthProvider } from "@/lib/catalog";
import { getEnv } from "@/lib/env";

export type OAuthProfile = {
  id: string;
  login: string;
  // Only an email address the provider has verified.
  email: string | null;
  avatarUrl: string | null;
};

type ProviderConfig = {
  clientId: string;
  clientSecret: string;
  authorizeUrl: string;
  tokenUrl: string;
  scope: string;
  fetchProfile: (accessToken: string) => Promise<OAuthProfile>;
};

async function requestJson<T>(url: string, schema: z.ZodType<T>, init: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`${new URL(url).host} responded with ${response.status}`);
  return schema.parse(await response.json());
}

const bearer = (token: string) => ({
  headers: { Accept: "application/json", Authorization: `Bearer ${token}`, "User-Agent": "slopendium" },
});

const httpsUrl = (value: string | null | undefined) => (value?.startsWith("https://") ? value : null);

const githubUser = z.object({ id: z.number(), login: z.string(), avatar_url: z.string().nullish() });
const githubEmails = z.array(z.object({ email: z.string(), primary: z.boolean(), verified: z.boolean() }));

async function fetchGithubProfile(token: string): Promise<OAuthProfile> {
  const [user, emails] = await Promise.all([
    requestJson("https://api.github.com/user", githubUser, bearer(token)),
    requestJson("https://api.github.com/user/emails", githubEmails, bearer(token)),
  ]);
  return {
    id: String(user.id),
    login: user.login,
    email: emails.find((entry) => entry.primary && entry.verified)?.email ?? null,
    avatarUrl: httpsUrl(user.avatar_url),
  };
}

const gitlabUser = z.object({
  id: z.number(),
  username: z.string(),
  email: z.string().nullish(),
  confirmed_at: z.string().nullish(),
  avatar_url: z.string().nullish(),
});

async function fetchGitlabProfile(token: string): Promise<OAuthProfile> {
  const user = await requestJson(`${getEnv().GITLAB_URL}/api/v4/user`, gitlabUser, bearer(token));
  return {
    id: String(user.id),
    login: user.username,
    email: user.confirmed_at && user.email ? user.email : null,
    avatarUrl: httpsUrl(user.avatar_url),
  };
}

function getConfig(provider: OAuthProvider): ProviderConfig | null {
  const env = getEnv();
  if (provider === "github") {
    if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) return null;
    return {
      clientId: env.GITHUB_CLIENT_ID,
      clientSecret: env.GITHUB_CLIENT_SECRET,
      authorizeUrl: "https://github.com/login/oauth/authorize",
      tokenUrl: "https://github.com/login/oauth/access_token",
      scope: "read:user user:email",
      fetchProfile: fetchGithubProfile,
    };
  }
  if (!env.GITLAB_CLIENT_ID || !env.GITLAB_CLIENT_SECRET) return null;
  return {
    clientId: env.GITLAB_CLIENT_ID,
    clientSecret: env.GITLAB_CLIENT_SECRET,
    authorizeUrl: `${env.GITLAB_URL}/oauth/authorize`,
    tokenUrl: `${env.GITLAB_URL}/oauth/token`,
    scope: "read_user",
    fetchProfile: fetchGitlabProfile,
  };
}

export function enabledProviders(): OAuthProvider[] {
  return OAUTH_PROVIDERS.filter((provider) => getConfig(provider) !== null);
}

export function parseProvider(value: string): OAuthProvider | null {
  const provider = OAUTH_PROVIDERS.find((candidate) => candidate === value);
  return provider && getConfig(provider) ? provider : null;
}

const callbackUrl = (provider: OAuthProvider) => `${getEnv().APP_URL}/api/auth/${provider}/callback`;

function requireConfig(provider: OAuthProvider): ProviderConfig {
  const config = getConfig(provider);
  if (!config) throw new Error(`The ${provider} provider isn't configured`);
  return config;
}

export function authorizationUrl(provider: OAuthProvider, state: string, verifier: string): string {
  const config = requireConfig(provider);
  const url = new URL(config.authorizeUrl);
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: callbackUrl(provider),
    response_type: "code",
    scope: config.scope,
    state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
  }).toString();
  return url.toString();
}

const tokenResponse = z.object({ access_token: z.string().min(1) });

export async function exchangeCode(provider: OAuthProvider, code: string, verifier: string): Promise<OAuthProfile> {
  const config = requireConfig(provider);
  const { access_token } = await requestJson(config.tokenUrl, tokenResponse, {
    method: "POST",
    headers: { Accept: "application/json", "User-Agent": "slopendium" },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code,
      code_verifier: verifier,
      grant_type: "authorization_code",
      redirect_uri: callbackUrl(provider),
    }),
  });
  return config.fetchProfile(access_token);
}
