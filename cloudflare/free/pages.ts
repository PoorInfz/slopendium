import { fromCache } from "../src/cache.ts";
import { isCacheable } from "../src/forward.ts";
import { unavailable } from "../src/unavailable.ts";

// A free public address on pages.dev. It stores nothing: it passes each visit to the "gate"
// Worker, which reaches the server through a private tunnel.
type Env = { GATE: Fetcher };

function toServer(request: Request): Request {
  const { host, protocol } = new URL(request.url);
  const forwarded = new Request(request, { redirect: "manual" });
  forwarded.headers.set("X-Forwarded-Host", host);
  forwarded.headers.set("X-Forwarded-Proto", protocol.replace(":", ""));
  // Cloudflare changes CF-Connecting-IP and X-Forwarded-For in its internal hops, so the IP
  // travels separately. Whatever the visitor sends is overwritten.
  forwarded.headers.set("X-Visitor-IP", request.headers.get("CF-Connecting-IP") ?? "unknown");
  return forwarded;
}

export default {
  async fetch(request, env, ctx) {
    const load = () => env.GATE.fetch(toServer(request));
    try {
      const response = isCacheable(request) ? await fromCache(request, ctx, load) : await load();
      // 502 and 52x-53x: the tunnel or the server are down.
      return response.status === 502 || response.status >= 520 ? unavailable(request) : response;
    } catch (error) {
      console.error("The server isn't responding:", error);
      return unavailable(request);
    }
  },
} satisfies ExportedHandler<Env>;
