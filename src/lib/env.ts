import "server-only";
import { z } from "zod";

const optional = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined);

const url = z.url({ protocol: /^https?$/ }).transform((value) => value.replace(/\/+$/, ""));

const envSchema = z
  .object({
    APP_NAME: z.string().trim().min(1).default("Slopendium"),
    APP_URL: url.default("http://localhost:3000"),
    // Who is responsible for the site and which address to write to. Shown in privacy and
    // contact.
    LEGAL_NAME: optional,
    CONTACT_EMAIL: optional.pipe(z.email().optional()),
    // The site's X account, with or without the @. Shown in the header, the footer and contact.
    SITE_X: optional.pipe(
      z
        .string()
        .regex(/^@?\w{1,15}$/, "use only the account name")
        .transform((value) => value.replace("@", ""))
        .optional(),
    ),
    DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, "must start with postgres://"),
    CLIENT_IP_HEADER: z.string().trim().min(1).default("x-forwarded-for"),
    MODERATION_MODE: z.enum(["auto", "manual"]).default("auto"),
    STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
    UPLOADS_DIR: z.string().trim().min(1).default("./uploads"),
    S3_ENDPOINT: optional,
    S3_REGION: z.string().trim().min(1).default("auto"),
    S3_BUCKET: optional,
    S3_ACCESS_KEY_ID: optional,
    S3_SECRET_ACCESS_KEY: optional,
    S3_FORCE_PATH_STYLE: z.enum(["true", "false"]).default("true"),
    GITHUB_CLIENT_ID: optional,
    GITHUB_CLIENT_SECRET: optional,
    GITLAB_CLIENT_ID: optional,
    GITLAB_CLIENT_SECRET: optional,
    GITLAB_URL: url.default("https://gitlab.com"),
    GITHUB_TOKEN: optional,
    GITLAB_TOKEN: optional,
  })
  .superRefine((env, context) => {
    if (env.STORAGE_DRIVER !== "s3") return;
    for (const name of ["S3_BUCKET", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY"] as const) {
      if (!env[name]) context.addIssue({ code: "custom", path: [name], message: "required with STORAGE_DRIVER=s3" });
    }
  });

export type Env = z.infer<typeof envSchema>;

// An empty variable in .env is the same as leaving it out.
const definedVariables = () => Object.fromEntries(Object.entries(process.env).filter(([, value]) => value !== ""));

let cached: Env | undefined;

// Validated on first use and not on import, so the site can be built without an .env.
export function getEnv(): Env {
  if (cached) return cached;
  const result = envSchema.safeParse(definedVariables());
  if (!result.success) {
    const details = result.error.issues.map((issue) => `  ${issue.path.join(".")}: ${issue.message}`).join("\n");
    throw new Error(`Invalid configuration. Check your .env:\n${details}`);
  }
  cached = result.data;
  return cached;
}
