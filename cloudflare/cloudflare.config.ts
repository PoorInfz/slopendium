import { bindings, defineConfig, defineContainer, exports, triggers } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

// ---------------------------------------------------------------------------
// Lo que tienes que ajustar
// ---------------------------------------------------------------------------
const NAME = "slopendium";
// Tu dominio, sin https://. Tiene que estar en tu cuenta de Cloudflare.
const DOMAIN = "slopendium.example.org";
// Donde se ejecuta la web. Ponla cerca de la base de datos: weur, eeur, enam,
// wnam, sam, apac, oc, afr o me.
const LOCATION = "weur";
// Buzón de imágenes de R2 y dirección S3 de tu cuenta.
const BUCKET = "slopendium-images";
const ACCOUNT_ID = "00000000000000000000000000000000";
// auto: los juegos se publican al instante. manual: los revisas antes en /admin.
const MODERATION_MODE = "auto";
// Quién responde de la web y su correo: salen en privacidad y contacto.
const LEGAL_NAME = "";
const CONTACT_EMAIL = "";
// La cuenta de X de la web, sin arroba.
const SITE_X = "";
// Claves opcionales que vayas a usar. Las que pongas aquí tienen que estar
// también en secrets.json: "GITHUB_CLIENT_ID", "GITHUB_CLIENT_SECRET",
// "GITLAB_CLIENT_ID", "GITLAB_CLIENT_SECRET", "GITHUB_TOKEN", "GITLAB_TOKEN".
const OPTIONAL_SECRETS: string[] = [];
// ---------------------------------------------------------------------------

const web = defineContainer({
  name: `${NAME}-web`,
  schedulingPolicy: "durable-object",
  images: { web: { dockerfile: "../Dockerfile", buildContext: ".." } },
});

export default defineConfig({
  worker: {
    name: NAME,
    entrypoint,
    compatibilityDate: "2026-12-17",
    domains: [DOMAIN],
    workersDev: false,
    observability: { enabled: true },
    // Una visita cada 5 minutos mantiene la web encendida y, con ella, la
    // revisión de repositorios. Sin esto se duerme al rato de no tener visitas:
    // gastas menos, pero la siguiente visita espera a que arranque.
    triggers: [triggers.scheduled({ schedule: "*/5 * * * *" })],
    env: {
      WEB: bindings.durableObject({ worker: NAME, exportName: "Web" }),
      LOCATION: bindings.text(LOCATION),
      APP_NAME: bindings.text("Slopendium"),
      APP_URL: bindings.text(`https://${DOMAIN}`),
      MODERATION_MODE: bindings.text(MODERATION_MODE),
      LEGAL_NAME: bindings.text(LEGAL_NAME),
      CONTACT_EMAIL: bindings.text(CONTACT_EMAIL),
      SITE_X: bindings.text(SITE_X),
      S3_ENDPOINT: bindings.text(`https://${ACCOUNT_ID}.r2.cloudflarestorage.com`),
      S3_BUCKET: bindings.text(BUCKET),
      // Valores secretos: no van en este archivo. La guía explica cómo ponerlos.
      DATABASE_URL: bindings.secret(),
      S3_ACCESS_KEY_ID: bindings.secret(),
      S3_SECRET_ACCESS_KEY: bindings.secret(),
      ...Object.fromEntries(OPTIONAL_SECRETS.map((name) => [name, bindings.secret()])),
    },
    exports: { Web: exports.durableObject({ storage: "sqlite", container: web }) },
  },
  containers: [web],
});
