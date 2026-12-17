import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { getDefaultPortalForRole, getSession } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import {
  projectAssignments,
  projects,
  projectTasks,
  projectUpdates,
  quoteRequests,
  users,
} from "@/db/schema";
import { getActiveServices } from "@/lib/site-data";
import {
  ManagerDashboard,
  type UpdateWithAuthor,
  type WorkerOption,
} from "@/components/ManagerDashboard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Paneli i Menaxherit",
  robots: { index: false, follow: false },
};

export default async function ManagerPage() {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  if (session.role !== "SUPERADMIN" && session.role !== "MENAGJERI") {
    redirect(getDefaultPortalForRole(session.role));
  }

  let quotesList: (typeof quoteRequests.$inferSelect)[] = [];
  let projectsList: (typeof projects.$inferSelect)[] = [];
  let workersList: WorkerOption[] = [];
  let assignmentsList: (typeof projectAssignments.$inferSelect)[] = [];
  let tasksList: (typeof projectTasks.$inferSelect)[] = [];
  let updatesList: UpdateWithAuthor[] = [];

  if (isDatabaseConfigured()) {
    const db = getDb();
    const [qRows, pRows, wRows, aRows, tRows, uRows, allUsers] =
      await Promise.all([
        db
          .select()
          .from(quoteRequests)
          .orderBy(desc(quoteRequests.createdAt)),
        db.select().from(projects).orderBy(desc(projects.createdAt)),
        db
          .select({
            id: users.id,
            name: users.name,
            email: users.email,
          })
          .from(users)
          .where(and(eq(users.role, "PUNETORET"), eq(users.active, true))),
        db.select().from(projectAssignments),
        db.select().from(projectTasks).orderBy(desc(projectTasks.createdAt)),
        db
          .select()
          .from(projectUpdates)
          .orderBy(desc(projectUpdates.createdAt))
          .limit(50),
        db.select({ id: users.id, name: users.name }).from(users),
      ]);

    const nameMap = Object.fromEntries(allUsers.map((u) => [u.id, u.name]));
    quotesList = qRows;
    projectsList = pRows;
    workersList = wRows;
    assignmentsList = aRows;
    tasksList = tRows;
    updatesList = uRows.map((u) => ({
      ...u,
      authorName: nameMap[u.authorId] ?? "Përdorues",
    }));
  }

  const servicesList = await getActiveServices();

  return (
    <ManagerDashboard
      userName={session.name}
      userEmail={session.email}
      role={session.role}
      initialQuotes={quotesList}
      initialProjects={projectsList}
      workers={workersList}
      initialAssignments={assignmentsList}
      initialTasks={tasksList}
      initialUpdates={updatesList}
      services={servicesList}
    />
  );
}
