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

// Any one of these is enough for the risk to be high.
const SEVERE: CryptoReason[] = ["PAY_TO_START", "EARNINGS", "GAMBLING", "CUSTODY"];
// With this many reasons, even minor ones, too.
const MANY = 3;

// Nobody chooses the risk: it comes from what the uploader declares and from what they
// don't provide. Returns null if the game doesn't use crypto.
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
