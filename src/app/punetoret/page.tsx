import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { and, desc, eq, inArray } from "drizzle-orm";
import { getSession } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import {
  projectAssignments,
  projects,
  projectTasks,
  projectUpdates,
  type Project,
  type ProjectTask,
  type ProjectUpdate,
} from "@/db/schema";
import { WorkerPortalClient } from "@/components/WorkerPortalClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Portali i Punëtorëve",
  robots: { index: false, follow: false },
};

export default async function WorkerPage() {
  const session = await getSession();
  if (!session) redirect("/admin/login");

  let assignedProjects: Project[] = [];
  let myTasks: ProjectTask[] = [];
  let myUpdates: ProjectUpdate[] = [];

  if (isDatabaseConfigured()) {
    const db = getDb();

    if (session.role === "PUNETORET") {
      const activeAssignments = await db
        .select({ projectId: projectAssignments.projectId })
        .from(projectAssignments)
        .where(
          and(
            eq(projectAssignments.workerId, session.userId),
            eq(projectAssignments.active, true)
          )
        );

      const projectIds = activeAssignments.map((a) => a.projectId);
      if (projectIds.length > 0) {
        [assignedProjects, myTasks, myUpdates] = await Promise.all([
          db
            .select()
            .from(projects)
            .where(inArray(projects.id, projectIds))
            .orderBy(desc(projects.updatedAt)),
          db
            .select()
            .from(projectTasks)
            .where(
              and(
                inArray(projectTasks.projectId, projectIds),
                eq(projectTasks.assignedToId, session.userId)
              )
            )
            .orderBy(desc(projectTasks.createdAt)),
          db
            .select()
            .from(projectUpdates)
            .where(inArray(projectUpdates.projectId, projectIds))
            .orderBy(desc(projectUpdates.createdAt))
            .limit(20),
        ]);
      }
    } else {
      // SUPERADMIN ose MENAGJERI mund të shohin pamjen e punëtorit
      [assignedProjects, myTasks, myUpdates] = await Promise.all([
        db.select().from(projects).orderBy(desc(projects.updatedAt)).limit(20),
        db
          .select()
          .from(projectTasks)
          .orderBy(desc(projectTasks.createdAt))
          .limit(20),
        db
          .select()
          .from(projectUpdates)
          .orderBy(desc(projectUpdates.createdAt))
          .limit(20),
      ]);
    }
  }

  return (
    <WorkerPortalClient
      userName={session.name}
      userEmail={session.email}
      role={session.role}
      assignedProjects={assignedProjects}
      initialTasks={myTasks}
      initialUpdates={myUpdates}
    />
  );
}
