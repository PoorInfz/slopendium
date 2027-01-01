import { z } from "zod";
import { key } from "./form";

const isSafeUrl = (value: string) => {
  try {
    const url = new URL(value);
    // No javascript: or data:, credentials in the URL or names without a domain.
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password && url.hostname.includes(".");
  } catch {
    return false;
  }
};

export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, key("tooLong"))
    .transform((value) => value || null);

export const optionalUrl = z
  .string()
  .trim()
  .max(500, key("tooLong"))
  .refine((value) => value === "" || isSafeUrl(value), key("url"))
  .transform((value) => value || null);

// Accepts a username, @username or the profile link, and saves only the username.
export const optionalXHandle = z
  .string()
  .trim()
  .transform((value) => value.replace(/^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x|twitter)\.com\//i, ""))
  .transform((value) => value.replace(/^@/, "").replace(/[/?#].*$/, ""))
  .refine((value) => value === "" || /^\w{1,15}$/.test(value), key("xHandle"))
  .transform((value) => value || null);
