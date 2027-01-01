import type { NextConfig } from "next";

// The whole site renders per request: the header depends on the session, the site's name is
// read at run time and the CSP uses a unique nonce. That's why Cache Components stays off.
const nextConfig: NextConfig = {
  // Only the Docker image uses the standalone server; npm start uses next start.
  output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined,
  poweredByHeader: false,
  images: {
    localPatterns: [
      { pathname: "/uploads/**", search: "" },
      { pathname: "/seed/**", search: "" },
    ],
  },
  // The OpenGraph cards read the fonts and the logo from disk.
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
