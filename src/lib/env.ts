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
    // Quién responde de la web y a qué correo escribirle. Salen en privacidad y contacto.
    LEGAL_NAME: optional,
    CONTACT_EMAIL: optional.pipe(z.email().optional()),
    // La cuenta de X de la web, con o sin arroba. Sale en la cabecera, el pie y contacto.
    SITE_X: optional.pipe(
      z
        .string()
        .regex(/^@?\w{1,15}$/, "pon solo el nombre de la cuenta")
        .transform((value) => value.replace("@", ""))
        .optional(),
    ),
    DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, "debe empezar por postgres://"),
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
      if (!env[name]) context.addIssue({ code: "custom", path: [name], message: "hace falta con STORAGE_DRIVER=s3" });
    }
  });

export type Env = z.infer<typeof envSchema>;

// Una variable vacía en .env equivale a no definirla.
const definedVariables = () => Object.fromEntries(Object.entries(process.env).filter(([, value]) => value !== ""));

let cached: Env | undefined;

// Se valida en el primer uso y no al importar, para poder compilar sin .env.
export function getEnv(): Env {
  if (cached) return cached;
  const result = envSchema.safeParse(definedVariables());
  if (!result.success) {
    const details = result.error.issues.map((issue) => `  ${issue.path.join(".")}: ${issue.message}`).join("\n");
    throw new Error(`Configuración no válida. Revisa tu .env:\n${details}`);
  }
  cached = result.data;
  return cached;
}
