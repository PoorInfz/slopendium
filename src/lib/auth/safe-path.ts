const BASE = "http://internal.invalid";

// Solo admite rutas de este sitio. Evita que ?next= lleve a otro dominio con
// variantes como //otro.com, /\otro.com o saltos de línea.
export function safePath(value: unknown, fallback = "/"): string {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  try {
    const url = new URL(value, BASE);
    if (url.origin !== BASE || url.pathname.startsWith("//")) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
