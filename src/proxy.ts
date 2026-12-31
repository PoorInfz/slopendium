import { type NextRequest, NextResponse } from "next/server";

const isDev = process.env.NODE_ENV === "development";

// La web se abre desde una sola dirección: la sesión y el recuento de partidas
// solo valen en ella. Quien entra con www. o por pages.dev va a la buena.
function redirectToMain(request: NextRequest): NextResponse | null {
  if (!process.env.APP_URL || !["GET", "HEAD"].includes(request.method)) return null;
  const main = new URL(process.env.APP_URL);
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "";
  if (host === main.host || !(host === `www.${main.host}` || host.endsWith(".pages.dev"))) return null;
  const target = new URL(request.nextUrl.pathname + request.nextUrl.search, main);
  // Una hora, y no para siempre, por si un día cambia el dominio.
  return NextResponse.redirect(target, { status: 308, headers: { "Cache-Control": "max-age=3600" } });
}

// Cabeceras de seguridad. Next.js lee el nonce de la CSP de la petición y lo
// añade a sus propios scripts; cualquier otro script en línea queda bloqueado.
export function proxy(request: NextRequest) {
  const redirection = redirectToMain(request);
  if (redirection) return redirection;
  const nonce = btoa(crypto.randomUUID());
  const csp = [
    "default-src 'self'",
    // React necesita eval solo en desarrollo.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data: https:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|seed/|uploads/|icon.svg).*)"],
};
