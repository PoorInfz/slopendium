import { z } from "zod";
import {
  CLOSED_SOURCE,
  CONTRIBUTION_ROLES,
  CRYPTO_FLAGS,
  CRYPTO_NETWORKS,
  CRYPTO_USES,
  ENGINES,
  GAME_NETWORKS,
  GAME_STATUSES,
  GENRES,
  LICENSES,
  OPEN_LICENSES,
  PLATFORMS,
  VIBE_TOOLS,
} from "@/lib/catalog";
import { key } from "./form";
import { optionalText, optionalUrl, optionalXHandle } from "./links";

export const MAX_GALLERY = 6;
export const MAX_TAGS = 8;
export const MAX_VIBE_TOOLS = 10;
export const MAX_SUMMARY = 160;
export const MAX_CRYPTO_PURPOSE = 300;

const unique = <Value>(values: Value[]) => [...new Set(values)];

const isObject = ({ value }: { value: unknown }) => typeof value === "object" && value !== null;

const imageUrl = z.string().regex(/^\/(uploads|seed)\/[\w-]+\.webp$/, key("imageRequired"));

const tag = z
  .string()
  .trim()
  .toLowerCase()
  .transform((value) => value.replace(/\s+/g, "-"))
  .pipe(z.string().regex(/^[\p{L}\p{N}][\p{L}\p{N}.+#-]{0,23}$/u, key("tag")));

// "cursor" y "Cursor" son la misma herramienta: se guarda con su grafía habitual.
const vibeTool = z
  .string()
  .trim()
  .min(1, key("tag"))
  .max(30, key("tag"))
  .regex(/^[\p{L}\p{N}][\p{L}\p{N} .+#/-]*$/u, key("tag"))
  .transform((value) => VIBE_TOOLS.find((tool) => tool.toLowerCase() === value.toLowerCase()) ?? value);

// También se llama con el formulario a medias, cuando todavía no hay respuesta.
const usesCrypto = (game: { crypto?: unknown }) => game.crypto === "OPTIONAL" || game.crypto === "REQUIRED";

const NO_CRYPTO = {
  cryptoNetwork: null,
  cryptoToken: null,
  cryptoPurpose: null,
  cryptoRealValue: true,
  cryptoFlags: [],
  cryptoContractUrl: null,
  cryptoAuditUrl: null,
};

export const gameSchema = z
  .object({
    title: z.string().trim().min(2, key("titleLength")).max(60, key("titleLength")),
    summary: z.string().trim().min(10, key("summaryLength")).max(MAX_SUMMARY, key("summaryLength")),
    descriptionMd: z.string().trim().min(20, key("descriptionLength")).max(20_000, key("tooLong")),
    genre: z.array(z.enum(GENRES)).min(1, key("chooseOne")).max(3, key("chooseThree")).transform(unique),
    tags: z.array(tag).max(MAX_TAGS, key("tooMany")).transform(unique),
    platforms: z.array(z.enum(PLATFORMS)).min(1, key("chooseOne")).transform(unique),
    status: z.enum(GAME_STATUSES, key("chooseOne")),
    engine: z.enum(ENGINES, key("chooseOne")),

    repoUrl: optionalUrl.refine((value) => value === null || value.startsWith("https://"), key("repoUrl")),
    licenseCode: z.enum(LICENSES, key("chooseOne")),
    licenseAssets: z.union([z.enum(OPEN_LICENSES), z.literal("").transform(() => null)]),

    thumbnailUrl: imageUrl,
    galleryUrls: z.array(imageUrl).max(MAX_GALLERY, key("tooMany")).transform(unique),
    trailerUrl: optionalUrl,

    creatorX: optionalXHandle,
    demoUrl: optionalUrl,
    downloadUrl: optionalUrl,
    websiteUrl: optionalUrl,
    socialLinks: z
      .partialRecord(z.enum(GAME_NETWORKS), optionalUrl)
      .transform((links) =>
        Object.fromEntries(Object.entries(links).filter((entry): entry is [string, string] => Boolean(entry[1]))),
      ),

    vibeStack: z.array(vibeTool).max(MAX_VIBE_TOOLS, key("tooMany")).transform(unique),
    vibeLogMd: optionalText(20_000),
    seedPrompt: optionalText(10_000),
    remixOfProposalId: z.union([z.uuid(), z.literal("").transform(() => null)]),

    crypto: z.enum(CRYPTO_USES, key("chooseOne")),
    cryptoNetwork: z.union([z.enum(CRYPTO_NETWORKS), z.literal("").transform(() => null)]),
    cryptoToken: z
      .string()
      .trim()
      .transform((value) => value.replace(/^\$/, ""))
      .refine((value) => value === "" || /^[\p{L}\p{N}]{1,12}$/u.test(value), key("cryptoToken"))
      .transform((value) => value || null),
    cryptoPurpose: optionalText(MAX_CRYPTO_PURPOSE),
    cryptoRealValue: z.boolean(),
    cryptoFlags: z.array(z.enum(CRYPTO_FLAGS)).transform(unique),
    cryptoContractUrl: optionalUrl,
    cryptoAuditUrl: optionalUrl,

    seekingContributors: z.boolean(),
    contributionRoles: z.array(z.enum(CONTRIBUTION_ROLES)).transform(unique),
    issuesUrl: optionalUrl,
    contributingUrl: optionalUrl,
    localSetupMd: optionalText(4_000),
  })
  .refine((game) => !game.seekingContributors || game.contributionRoles?.length > 0, {
    path: ["contributionRoles"],
    message: key("chooseRole"),
    // Avisa aunque queden otros campos por corregir.
    when: isObject,
  })
  .refine((game) => game.licenseCode === CLOSED_SOURCE || game.repoUrl !== null, {
    path: ["repoUrl"],
    message: key("required"),
    when: isObject,
  })
  // Sin código que abrir, tiene que haber al menos una forma de jugarlo o verlo.
  .refine(
    (game) => game.licenseCode !== CLOSED_SOURCE || Boolean(game.demoUrl || game.downloadUrl || game.websiteUrl),
    {
      path: ["demoUrl"],
      message: key("playable"),
      when: isObject,
    },
  )
  .refine((game) => !usesCrypto(game) || game.cryptoNetwork !== null, {
    path: ["cryptoNetwork"],
    message: key("chooseOne"),
    when: isObject,
  })
  .refine((game) => !usesCrypto(game) || (game.cryptoPurpose?.length ?? 0) >= 10, {
    path: ["cryptoPurpose"],
    message: key("cryptoPurpose"),
    when: isObject,
  })
  .transform((game) => (game.licenseCode === CLOSED_SOURCE ? { ...game, repoUrl: null, licenseAssets: null } : game))
  .transform((game) => (game.crypto === "NONE" ? { ...game, ...NO_CRYPTO } : game))
  // En una red de pruebas no hay dinero que perder: esos avisos no aplican.
  .transform((game) => (game.cryptoRealValue ? game : { ...game, cryptoFlags: [] }));

export type GameInput = z.input<typeof gameSchema>;
export type GameData = z.output<typeof gameSchema>;

export const GAME_STEPS = [
  { id: "basics", fields: ["title", "summary", "descriptionMd", "genre", "tags", "platforms", "status", "engine"] },
  { id: "code", fields: ["repoUrl", "licenseCode", "licenseAssets"] },
  { id: "box", fields: ["thumbnailUrl", "galleryUrls", "trailerUrl"] },
  { id: "links", fields: ["creatorX", "demoUrl", "downloadUrl", "websiteUrl", "socialLinks"] },
  {
    id: "crypto",
    fields: [
      "crypto",
      "cryptoNetwork",
      "cryptoToken",
      "cryptoPurpose",
      "cryptoRealValue",
      "cryptoFlags",
      "cryptoContractUrl",
      "cryptoAuditUrl",
    ],
  },
  { id: "vibe", fields: ["vibeStack", "vibeLogMd", "seedPrompt", "remixOfProposalId"] },
  { id: "team", fields: ["seekingContributors", "contributionRoles", "issuesUrl", "contributingUrl", "localSetupMd"] },
] as const satisfies { id: string; fields: (keyof GameInput)[] }[];

export function slugify(title: string, fallback = "game"): string {
  return (
    title
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60)
      .replace(/-+$/, "") || fallback
  );
}
