// The request the container receives. Inside Cloudflare it travels over http and without
// the domain: the site needs them to check where forms come from.
export function toContainer(request: Request): Request {
  const url = new URL(request.url);
  const { host, protocol } = url;
  url.protocol = "http:";
  url.host = "container";

  const forwarded = new Request(url, request);
  forwarded.headers.delete("host");
  forwarded.headers.set("X-Forwarded-Host", host);
  forwarded.headers.set("X-Forwarded-Proto", protocol.replace(":", ""));
  // Replaced entirely: whatever the visitor sends in this header is worthless, and the usage
  // limits depend on it.
  forwarded.headers.set("X-Forwarded-For", request.headers.get("CF-Connecting-IP") ?? "unknown");
  return forwarded;
}

// Files whose name changes if their content changes.
const IMMUTABLE = ["/_next/static/", "/uploads/"];

export const isCacheable = (request: Request) =>
  request.method === "GET" &&
  !request.headers.has("Range") &&
  IMMUTABLE.some((prefix) => new URL(request.url).pathname.startsWith(prefix));
