import { fromCache } from "../src/cache.ts";
import { isCacheable } from "../src/forward.ts";
import { unavailable } from "../src/unavailable.ts";

// Dirección pública y gratuita en pages.dev. No guarda nada: pasa cada visita
// al Worker «gate», que llega al servidor por un túnel privado.
type Env = { GATE: Fetcher };

function toServer(request: Request): Request {
  const { host, protocol } = new URL(request.url);
  const forwarded = new Request(request, { redirect: "manual" });
  forwarded.headers.set("X-Forwarded-Host", host);
  forwarded.headers.set("X-Forwarded-Proto", protocol.replace(":", ""));
  // Cloudflare cambia CF-Connecting-IP y X-Forwarded-For en sus saltos internos,
  // así que la IP viaja aparte. Se pisa lo que mande el visitante.
  forwarded.headers.set("X-Visitor-IP", request.headers.get("CF-Connecting-IP") ?? "unknown");
  return forwarded;
}

export default {
  async fetch(request, env, ctx) {
    const load = () => env.GATE.fetch(toServer(request));
    try {
      const response = isCacheable(request) ? await fromCache(request, ctx, load) : await load();
      // 502 y 52x-53x: el túnel o el servidor están parados.
      return response.status === 502 || response.status >= 520 ? unavailable(request) : response;
    } catch (error) {
      console.error("El servidor no responde:", error);
      return unavailable(request);
    }
  },
} satisfies ExportedHandler<Env>;
