import type { NextConfig } from "next";

// Toda la web se renderiza por petición: la cabecera depende de la sesión, el
// nombre del sitio se lee en tiempo de ejecución y la CSP usa un nonce único.
// Por eso Cache Components queda desactivado.
const nextConfig: NextConfig = {
  // Solo la imagen de Docker usa el servidor autónomo; npm start usa next start.
  output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined,
  poweredByHeader: false,
  images: {
    localPatterns: [
      { pathname: "/uploads/**", search: "" },
      { pathname: "/seed/**", search: "" },
    ],
  },
  // Las tarjetas OpenGraph leen las fuentes y el logo del disco.
  outputFileTracingIncludes: { "/**": ["./assets/fonts/*.woff"] },
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
