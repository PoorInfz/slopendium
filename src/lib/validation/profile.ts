import { z } from "zod";
import { PROFILE_NETWORKS } from "@/lib/catalog";
import { optionalText, optionalUrl, optionalXHandle } from "./links";

export const MAX_BIO = 300;

const links = Object.fromEntries(PROFILE_NETWORKS.map((network) => [network, optionalUrl])) as Record<
  (typeof PROFILE_NETWORKS)[number],
  typeof optionalUrl
>;

export const profileSchema = z.object({ bio: optionalText(MAX_BIO), xHandle: optionalXHandle, ...links });
export type ProfileInput = z.input<typeof profileSchema>;
export const PROFILE_FIELDS = ["bio", "xHandle", ...PROFILE_NETWORKS] as const;
