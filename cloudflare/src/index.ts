import { DurableObject } from "cloudflare:workers";
import { fromCache } from "./cache.ts";
import { isCacheable, toContainer } from "./forward.ts";
import { unavailable } from "./unavailable.ts";

const PORT = 3000;
// The container shuts down after this long without visits.
const INACTIVITY_MS = 10 * 60 * 1000;
const START_ATTEMPTS = 150;

// Variables passed to the site as they are. They're the ones in .env.example.
const PASSED = [
  "APP_NAME",
  "APP_URL",
  "MODERATION_MODE",
  "DATABASE_URL",
  "S3_ENDPOINT",
  "S3_BUCKET",
  "S3_ACCESS_KEY_ID",
  "S3_SECRET_ACCESS_KEY",
  "LEGAL_NAME",
  "CONTACT_EMAIL",
  "SITE_X",
  "GITHUB_CLIENT_ID",
  "GITHUB_CLIENT_SECRET",
  "GITLAB_CLIENT_ID",
  "GITLAB_CLIENT_SECRET",
  "GITHUB_TOKEN",
  "GITLAB_TOKEN",
] as const;

// The optional ones may be missing.
type Env = Partial<Record<(typeof PASSED)[number], string>> & {
  WEB: DurableObjectNamespace<Web>;
  LOCATION: DurableObjectLocationHint;
};

// Starts the site, waits for it to respond and passes it the visits.
export class Web extends DurableObject<Env> {
  private starting: Promise<void> | undefined;
  private isReady = false;

  private get container(): Container {
    if (!this.ctx.container) throw new Error("The container is missing from cloudflare.config.ts");
    return this.ctx.container;
  }

  async fetch(request: Request): Promise<Response> {
    if (!this.isReady || !this.container.running) {
      // Visits that arrive at the same time share a single start.
      this.starting ??= this.start().finally(() => {
        this.starting = undefined;
      });
      await this.starting;
    }
    return this.container.getTcpPort(PORT).fetch(toContainer(request));
  }

  private async start(): Promise<void> {
    this.isReady = false;
    const image = this.container.images.web;
    if (!image) throw new Error("The 'web' image is missing from cloudflare.config.ts");

    // Publishing a new version doesn't restart what's already running: if the image has
    // changed, it's replaced here.
    if (this.container.running) {
      const current = (await this.container.inspect())?.image;
      if (current && current !== image) await this.container.destroy();
    }
    if (!this.container.running) {
      this.container.start({
        image,
        instance: "basic",
        // To reach the database, R2 and the repositories.
        enableInternet: true,
        env: {
          ...Object.fromEntries(PASSED.map((name) => [name, this.env[name] ?? ""])),
          STORAGE_DRIVER: "s3",
          S3_REGION: "auto",
        },
      });
    }
    await this.container.setInactivityTimeout(INACTIVITY_MS);

    // Before responding, the site applies pending migrations.
    const port = this.container.getTcpPort(PORT);
    let lastError: unknown;
    for (let attempt = 0; attempt < START_ATTEMPTS; attempt++) {
      try {
        const response = await port.fetch("http://container/api/health", { signal: AbortSignal.timeout(2000) });
        await response.body?.cancel();
        if (response.ok) {
          this.isReady = true;
          return;
        }
        lastError = new Error(`The site responded with ${response.status}`);
      } catch (error) {
        lastError = error;
      }
      await scheduler.wait(200);
    }
    throw new Error("The site didn't start. Check DATABASE_URL and the container logs.", {
      cause: lastError,
    });
  }
}

const getWeb = (env: Env) => env.WEB.getByName("web", { locationHint: env.LOCATION });

export default {
  async fetch(request, env, ctx) {
    const load = () => getWeb(env).fetch(request);
    try {
      return isCacheable(request) ? await fromCache(request, ctx, load) : await load();
    } catch (error) {
      console.error("The site isn't available:", error);
      return unavailable(request);
    }
  },
  async scheduled(_controller, env) {
    const response = await getWeb(env).fetch(new Request(`${env.APP_URL}/api/health`));
    await response.body?.cancel();
    if (!response.ok) throw new Error(`The site responded with ${response.status}`);
  },
} satisfies ExportedHandler<Env>;
