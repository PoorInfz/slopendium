import { hash, verify } from "@node-rs/argon2";

// Argon2id con los parámetros mínimos que recomienda OWASP.
const OPTIONS = { memoryCost: 19456, timeCost: 2, parallelism: 1 };

export function hashPassword(password: string): Promise<string> {
  return hash(password, OPTIONS);
}

let decoy: Promise<string> | undefined;

// Sin hash guardado se verifica contra uno de relleno, para que el tiempo de
// respuesta no revele si la cuenta existe.
export async function verifyPassword(storedHash: string | null | undefined, password: string): Promise<boolean> {
  decoy ??= hashPassword("sin-cuenta");
  const matches = await verify(storedHash ?? (await decoy), password);
  return Boolean(storedHash) && matches;
}
