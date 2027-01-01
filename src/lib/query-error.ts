import { type ErrorKey, getDictionary } from "./i18n";

// Messages that can be shown from ?error=. Any other value is ignored, so a link can't put
// arbitrary text on the page.
const ALLOWED: readonly ErrorKey[] = [
  "oauthUnavailable",
  "oauthCancelled",
  "oauthFailed",
  "oauthNoEmail",
  "oauthEmailInUse",
  "oauthAlreadyLinked",
  "oauthProviderTaken",
  "oauthLimited",
];

export async function queryError(value: string | string[] | undefined): Promise<string | undefined> {
  const key = ALLOWED.find((candidate) => candidate === value);
  return key && (await getDictionary()).errors[key];
}
