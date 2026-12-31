import { type ErrorKey, getDictionary } from "./i18n";

// Mensajes que se pueden mostrar a partir de ?error=. Cualquier otro valor se
// ignora, para que un enlace no pueda poner texto arbitrario en la página.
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
