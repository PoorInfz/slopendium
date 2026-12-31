// Sirve un archivo desde la caché de Cloudflare o lo pide y lo guarda. Se guarda
// sin comprimir: la caché no conserva bien los que llegan comprimidos y el
// navegador los recibiría rotos. Cloudflare los comprime al enviarlos.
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
