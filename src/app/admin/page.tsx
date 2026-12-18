import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { getDefaultPortalForRole, getSession } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { projects, quoteRequests, users, workerRequests } from "@/db/schema";
import { getActiveServices } from "@/lib/site-data";
import { AdminDashboard, type AdminWorkerRequest } from "@/components/AdminDashboard";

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
  let pendingWorkerRequests: AdminWorkerRequest[] = [];

  if (dbConfigured) {
    try {
      const db = getDb();
      const [quoteRows, projectRows, requestRows, people] = await Promise.all([
        db
          .select()
          .from(quoteRequests)
          .orderBy(desc(quoteRequests.createdAt)),
        db.select().from(projects).orderBy(desc(projects.createdAt)),
        db.select().from(workerRequests)
          .where(eq(workerRequests.status, "PENDING"))
          .orderBy(desc(workerRequests.createdAt)),
        db.select({ id: users.id, name: users.name }).from(users),
      ]);
      const nameById = Object.fromEntries(people.map((person) => [person.id, person.name]));
      allQuotes = quoteRows;
      allProjects = projectRows;
      pendingWorkerRequests = requestRows.map((request) => ({
        id: request.id,
        action: request.action,
        managerName: nameById[request.managerId] ?? "Menaxher",
        workerId: request.workerId,
        workerName: request.workerId ? nameById[request.workerId] ?? "Punëtor" : null,
        requestedName: request.requestedName,
        requestedEmail: request.requestedEmail,
        createdAt: request.createdAt,
      }));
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
      initialWorkerRequests={pendingWorkerRequests}
      services={servicesList}
      databaseConfigured={dbConfigured}
    />
  );
}
