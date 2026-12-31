import type { CryptoFlag, CryptoNetwork, CryptoRisk, CryptoUse } from "./catalog";

export type CryptoInfo = {
  crypto: CryptoUse;
  cryptoNetwork: CryptoNetwork | null;
  cryptoRealValue: boolean;
  cryptoFlags: CryptoFlag[];
  cryptoContractUrl: string | null;
  cryptoAuditUrl: string | null;
};

export type CryptoReason = CryptoFlag | "WALLET_REQUIRED" | "NO_CONTRACT" | "NO_AUDIT";

// Cualquiera de estos basta para que el riesgo sea alto.
const SEVERE: CryptoReason[] = ["PAY_TO_START", "EARNINGS", "GAMBLING", "CUSTODY"];
// Con tantos motivos, aunque sean menores, también.
const MANY = 3;

// El riesgo no lo elige nadie: sale de lo que declara quien sube el juego y de
// lo que no aporta. Devuelve null si el juego no usa crypto.
export function cryptoRisk(info: CryptoInfo): { level: CryptoRisk; reasons: CryptoReason[] } | null {
  if (info.crypto === "NONE") return null;
  if (!info.cryptoRealValue) return { level: "LOW", reasons: [] };

  const reasons: CryptoReason[] = [
    ...SEVERE.filter((reason) => info.cryptoFlags.some((flag) => flag === reason)),
    ...info.cryptoFlags.filter((flag) => !SEVERE.includes(flag)),
  ];
  if (info.crypto === "REQUIRED") reasons.push("WALLET_REQUIRED");
  if (!info.cryptoContractUrl) reasons.push("NO_CONTRACT");
  if (!info.cryptoAuditUrl) reasons.push("NO_AUDIT");

  const isHigh = reasons.length >= MANY || reasons.some((reason) => SEVERE.includes(reason));
  return { level: isHigh ? "HIGH" : reasons.length > 0 ? "MEDIUM" : "LOW", reasons };
}
