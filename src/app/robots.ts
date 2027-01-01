import type { MetadataRoute } from "next";
import { getEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/api/games/*/badge.svg", "/api/games/*/box.png"],
      disallow: ["/api/", "/admin", "/settings", "/login", "/register", "/submit", "/ai-lab/new", "/*/edit$"],
    },
    sitemap: `${getEnv().APP_URL}/sitemap.xml`,
  };
}
