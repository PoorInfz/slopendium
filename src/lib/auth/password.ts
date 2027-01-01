import { hash, verify } from "@node-rs/argon2";

// Argon2id with the minimum parameters OWASP recommends.
const OPTIONS = { memoryCost: 19456, timeCost: 2, parallelism: 1 };

export function hashPassword(password: string): Promise<string> {
  return hash(password, OPTIONS);
}

let decoy: Promise<string> | undefined;

// With no stored hash, it's checked against a decoy, so the response time doesn't reveal
// whether the account exists.
export async function verifyPassword(storedHash: string | null | undefined, password: string): Promise<boolean> {
  decoy ??= hashPassword("no-account");
  const matches = await verify(storedHash ?? (await decoy), password);
  return Boolean(storedHash) && matches;
}
