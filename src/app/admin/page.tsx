import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { desc } from "drizzle-orm";
import { getAdminSession } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { projects, quoteRequests } from "@/db/schema";
import { AdminDashboard } from "@/components/AdminDashboard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Paneli Admin",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const dbConfigured = isDatabaseConfigured();
  let allQuotes: (typeof quoteRequests.$inferSelect)[] = [];
  let allProjects: (typeof projects.$inferSelect)[] = [];

  if (dbConfigured) {
    try {
      const db = getDb();
      [allQuotes, allProjects] = await Promise.all([
        db
          .select()
          .from(quoteRequests)
          .orderBy(desc(quoteRequests.createdAt)),
        db.select().from(projects).orderBy(desc(projects.createdAt)),
      ]);
    } catch (error) {
      console.error("Gabim gjatë leximit në panelin admin:", error);
    }
  }

  return (
    <AdminDashboard
      adminEmail={session.email}
      initialQuotes={allQuotes}
      initialProjects={allProjects}
      databaseConfigured={dbConfigured}
    />
  );
}
