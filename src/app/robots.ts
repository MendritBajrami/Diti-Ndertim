import type { MetadataRoute } from "next";
import { getSiteConfig } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  const site = getSiteConfig();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/admin/*",
          "/menagjeri",
          "/menagjeri/*",
          "/punetoret",
          "/punetoret/*",
          "/api/*",
        ],
      },
    ],
    sitemap: `${site.siteUrl}/sitemap.xml`,
  };
}
