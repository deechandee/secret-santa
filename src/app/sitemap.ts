import type { MetadataRoute } from "next";
import { buildLocalePath, getBaseUrl, getEnabledLanguages } from "@/lib/content";

export const dynamic = "force-dynamic";

const PUBLIC_PATHS = [
  { path: "/", priority: 1.0, changeFrequency: "weekly" as const },
  { path: "/order", priority: 0.9, changeFrequency: "weekly" as const },
  { path: "/letter", priority: 0.7, changeFrequency: "monthly" as const },
  { path: "/certificate", priority: 0.7, changeFrequency: "monthly" as const },
  { path: "/contact", priority: 0.6, changeFrequency: "monthly" as const },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" as const },
  { path: "/refund", priority: 0.3, changeFrequency: "yearly" as const },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" as const },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getBaseUrl();
  const languages = await getEnabledLanguages();
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  for (const route of PUBLIC_PATHS) {
    const alternatesMap: Record<string, string> = {};
    for (const lang of languages) {
      alternatesMap[lang.code] = `${baseUrl}${buildLocalePath(lang.code, route.path)}`;
    }

    for (const lang of languages) {
      entries.push({
        url: `${baseUrl}${buildLocalePath(lang.code, route.path)}`,
        lastModified: now,
        changeFrequency: route.changeFrequency,
        priority: route.priority,
        alternates: {
          languages: alternatesMap,
        },
      });
    }
  }

  return entries;
}
