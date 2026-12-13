import type { MetadataRoute } from "next";
import { getBaseUrl } from "@/lib/content";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getBaseUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/admin/", "/api/admin", "/api/admin/", "/api/files/orders/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
