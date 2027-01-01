// Serves a file from Cloudflare's cache, or fetches and stores it. It's stored
// uncompressed: the cache doesn't keep compressed files well and the browser would receive
// them broken. Cloudflare compresses them when sending.
export async function fromCache(
  request: Request,
  ctx: Pick<ExecutionContext, "waitUntil">,
  load: () => Promise<Response>,
): Promise<Response> {
  const cached = await caches.default.match(request);
  if (cached) return cached;
  const response = await load();
  if (response.status !== 200) return response;
  const plain = new Response(response.body, response);
  plain.headers.delete("Content-Encoding");
  plain.headers.delete("Content-Length");
  ctx.waitUntil(caches.default.put(request, plain.clone()));
  return plain;
}
