// Petición que recibe el contenedor. Dentro de Cloudflare viaja por http y sin
// el dominio: la web los necesita para comprobar el origen de los formularios.
export function toContainer(request: Request): Request {
  const url = new URL(request.url);
  const { host, protocol } = url;
  url.protocol = "http:";
  url.host = "container";

  const forwarded = new Request(url, request);
  forwarded.headers.delete("host");
  forwarded.headers.set("X-Forwarded-Host", host);
  forwarded.headers.set("X-Forwarded-Proto", protocol.replace(":", ""));
  // Se sustituye entera: lo que mande el visitante en esta cabecera no vale, y
  // los límites de uso dependen de ella.
  forwarded.headers.set("X-Forwarded-For", request.headers.get("CF-Connecting-IP") ?? "unknown");
  return forwarded;
}

// Archivos cuyo nombre cambia si cambia su contenido.
const IMMUTABLE = ["/_next/static/", "/uploads/"];

export const isCacheable = (request: Request) =>
  request.method === "GET" &&
  !request.headers.has("Range") &&
  IMMUTABLE.some((prefix) => new URL(request.url).pathname.startsWith(prefix));
