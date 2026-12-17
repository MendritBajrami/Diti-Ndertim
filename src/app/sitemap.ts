import type { MetadataRoute } from "next";
import { getSiteConfig } from "@/config/site";
import { getPublishedProjects } from "@/lib/projects";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = getSiteConfig();
  const baseUrl = site.siteUrl.replace(/\/$/, "");

  const staticRoutes = [
    "",
    "/sherbimet",
    "/projektet",
    "/rreth-nesh",
    "/kontakt",
    "/kerko-oferte",
    "/privatesia",
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1.0 : 0.8,
  }));

  const publishedProjects = await getPublishedProjects();
  const projectRoutes = publishedProjects.map((project) => ({
    url: `${baseUrl}/projektet/${project.slug}`,
    lastModified: project.updatedAt,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...projectRoutes];
}
