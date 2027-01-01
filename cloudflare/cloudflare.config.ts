import { bindings, defineConfig, defineContainer, exports, triggers } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

// ---------------------------------------------------------------------------
// What you need to adjust
// ---------------------------------------------------------------------------
const NAME = "slopendium";
// Your domain, without https://. It has to be in your Cloudflare account.
const DOMAIN = "slopendium.example.org";
// Where the site runs. Put it near the database: weur, eeur, enam, wnam, sam, apac, oc, afr
// or me.
const LOCATION = "weur";
// The R2 image bucket and your account's S3 address.
const BUCKET = "slopendium-images";
const ACCOUNT_ID = "00000000000000000000000000000000";
// auto: games are published instantly. manual: you review them first in /admin.
const MODERATION_MODE = "auto";
// Who is responsible for the site and their email: shown in privacy and contact.
const LEGAL_NAME = "";
const CONTACT_EMAIL = "";
// The site's X account, without the @.
const SITE_X = "";
// Optional secrets you're going to use. Whatever you put here must also be in secrets.json:
// "GITHUB_CLIENT_ID", "GITHUB_CLIENT_SECRET", "GITLAB_CLIENT_ID", "GITLAB_CLIENT_SECRET",
// "GITHUB_TOKEN", "GITLAB_TOKEN".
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
    // A visit every 5 minutes keeps the site on and, with it, the repository checks. Without
    // this it goes to sleep after a while with no visits: you spend less, but the next visit
    // waits for it to start.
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
      // Secret values: they don't go in this file. The guide explains how to set them.
      DATABASE_URL: bindings.secret(),
      S3_ACCESS_KEY_ID: bindings.secret(),
      S3_SECRET_ACCESS_KEY: bindings.secret(),
      ...Object.fromEntries(OPTIONAL_SECRETS.map((name) => [name, bindings.secret()])),
    },
    exports: { Web: exports.durableObject({ storage: "sqlite", container: web }) },
  },
  containers: [web],
});
