import { createHash, randomBytes } from "node:crypto";

// The database only stores the hash: whoever reads it can't use it.
export const newToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export const RESET_HOURS = 24;
export const resetExpiry = () => new Date(Date.now() + RESET_HOURS * 60 * 60 * 1000);
export const resetUrl = (appUrl: string, token: string) => `${appUrl}/reset?token=${token}`;
