import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { getSession } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { users, workerRequests } from "@/db/schema";
import { ManagerWorkersClient } from "@/components/ManagerWorkersClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Punëtorët — Paneli i Menaxherit",
  robots: { index: false, follow: false },
};

export default async function ManagerWorkersPage() {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  if (session.role === "SUPERADMIN") redirect("/admin/punetoret");
  if (session.role !== "MENAGJERI") redirect("/punetoret");

  let workers: { id: number; name: string; email: string }[] = [];
  let pendingRequests: (typeof workerRequests.$inferSelect)[] = [];
  if (isDatabaseConfigured()) {
    const db = getDb();
    [workers, pendingRequests] = await Promise.all([
      db.select({ id: users.id, name: users.name, email: users.email })
        .from(users)
        .where(and(eq(users.role, "PUNETORET"), eq(users.active, true)))
        .orderBy(users.name),
      db.select().from(workerRequests).where(and(
        eq(workerRequests.managerId, session.userId),
        eq(workerRequests.status, "PENDING")
      )).orderBy(desc(workerRequests.createdAt)),
    ]);
  }

  return (
    <ManagerWorkersClient
      userName={session.name}
      userEmail={session.email}
      workers={workers}
      pendingRequests={pendingRequests}
    />
  );
}
