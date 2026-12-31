import type { MetadataRoute } from "next";
import { getEnv } from "@/lib/env";
import { getSitemapEntries } from "@/server/sitemap-queries";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { APP_URL } = getEnv();
  const { games, proposals, authors } = await getSitemapEntries();
  return [
    ...["", "/games", "/ai-lab", "/privacy", "/rules", "/contact"].map((path) => ({ url: `${APP_URL}${path}` })),
    ...games.map(({ slug, updatedAt }) => ({ url: `${APP_URL}/games/${slug}`, lastModified: updatedAt })),
    ...proposals.map(({ slug, updatedAt }) => ({ url: `${APP_URL}/ai-lab/${slug}`, lastModified: updatedAt })),
    ...authors.map(({ username }) => ({ url: `${APP_URL}/u/${username}` })),
  ];
}
