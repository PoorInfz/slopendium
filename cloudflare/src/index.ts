import { DurableObject } from "cloudflare:workers";
import { fromCache } from "./cache.ts";
import { isCacheable, toContainer } from "./forward.ts";
import { unavailable } from "./unavailable.ts";

const PORT = 3000;
// El contenedor se apaga tras este rato sin visitas.
const INACTIVITY_MS = 10 * 60 * 1000;
const START_ATTEMPTS = 150;

// Variables que se pasan tal cual a la web. Son las de .env.example.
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

// Las opcionales pueden no estar.
type Env = Partial<Record<(typeof PASSED)[number], string>> & {
  WEB: DurableObjectNamespace<Web>;
  LOCATION: DurableObjectLocationHint;
};

// Enciende la web, espera a que responda y le pasa las visitas.
export class Web extends DurableObject<Env> {
  private starting: Promise<void> | undefined;
  private isReady = false;

  private get container(): Container {
    if (!this.ctx.container) throw new Error("Falta el contenedor en cloudflare.config.ts");
    return this.ctx.container;
  }

  async fetch(request: Request): Promise<Response> {
    if (!this.isReady || !this.container.running) {
      // Las visitas que llegan a la vez comparten el mismo arranque.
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
    if (!image) throw new Error("Falta la imagen «web» en cloudflare.config.ts");

    // Publicar una versión nueva no reinicia lo que ya está en marcha: si la
    // imagen ha cambiado, se cambia aquí.
    if (this.container.running) {
      const current = (await this.container.inspect())?.image;
      if (current && current !== image) await this.container.destroy();
    }
    if (!this.container.running) {
      this.container.start({
        image,
        instance: "basic",
        // Para llegar a la base de datos, a R2 y a los repositorios.
        enableInternet: true,
        env: {
          ...Object.fromEntries(PASSED.map((name) => [name, this.env[name] ?? ""])),
          STORAGE_DRIVER: "s3",
          S3_REGION: "auto",
        },
      });
    }
    await this.container.setInactivityTimeout(INACTIVITY_MS);

    // Antes de responder, la web aplica las migraciones pendientes.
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
        lastError = new Error(`La web respondió ${response.status}`);
      } catch (error) {
        lastError = error;
      }
      await scheduler.wait(200);
    }
    throw new Error("La web no ha arrancado. Revisa DATABASE_URL y los registros del contenedor.", {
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
      console.error("La web no está disponible:", error);
      return unavailable(request);
    }
  },
  async scheduled(_controller, env) {
    const response = await getWeb(env).fetch(new Request(`${env.APP_URL}/api/health`));
    await response.body?.cancel();
    if (!response.ok) throw new Error(`La web respondió ${response.status}`);
  },
} satisfies ExportedHandler<Env>;
