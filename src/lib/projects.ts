import { desc, eq, and } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { projects, type Project } from "@/db/schema";

export async function getPublishedProjects(limit?: number): Promise<Project[]> {
  if (!isDatabaseConfigured()) {
    return [];
  }

  try {
    const db = getDb();
    const baseQuery = db
      .select()
      .from(projects)
      .where(eq(projects.publicationStatus, "PUBLISHED"))
      .orderBy(desc(projects.completionYear), desc(projects.createdAt));

    if (typeof limit === "number" && limit > 0) {
      return await baseQuery.limit(limit);
    }

    return await baseQuery;
  } catch (error) {
    console.error("Gabim gjatë leximit të projekteve të publikuara:", error);
    return [];
  }
}

export async function getPublishedProjectBySlug(
  slug: string
): Promise<Project | null> {
  if (!isDatabaseConfigured()) {
    return null;
  }

  try {
    const db = getDb();
    const rows = await db
      .select()
      .from(projects)
      .where(
        and(
          eq(projects.slug, slug),
          eq(projects.publicationStatus, "PUBLISHED")
        )
      )
      .limit(1);

    return rows[0] ?? null;
  } catch (error) {
    console.error("Gabim gjatë leximit të projektit:", error);
    return null;
  }
}
