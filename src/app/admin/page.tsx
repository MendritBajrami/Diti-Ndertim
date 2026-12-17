import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { desc } from "drizzle-orm";
import { getDefaultPortalForRole, getSession } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { projects, quoteRequests } from "@/db/schema";
import { getActiveServices } from "@/lib/site-data";
import { AdminDashboard } from "@/components/AdminDashboard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Superadmin — Paneli Kryesor",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminPage() {
  const session = await getSession();
  if (!session) {
    redirect("/admin/login");
  }
  if (session.role !== "SUPERADMIN") {
    redirect(getDefaultPortalForRole(session.role));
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

  const servicesList = await getActiveServices();

  return (
    <AdminDashboard
      userName={session.name}
      userEmail={session.email}
      initialQuotes={allQuotes}
      initialProjects={allProjects}
      services={servicesList}
      databaseConfigured={dbConfigured}
    />
  );
}
