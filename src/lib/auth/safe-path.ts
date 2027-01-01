const BASE = "http://internal.invalid";

// Only allows paths on this site. Stops ?next= from leading to another domain with variants
// such as //other.com, /\other.com or line breaks.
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
