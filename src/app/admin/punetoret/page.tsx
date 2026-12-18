import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { getDefaultPortalForRole, getSession } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { users } from "@/db/schema";
import { AdminWorkersClient } from "@/components/AdminWorkersClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Punëtorët — Superadmin",
  robots: { index: false, follow: false },
};

export default async function AdminWorkersPage() {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  if (session.role !== "SUPERADMIN") redirect(getDefaultPortalForRole(session.role));

  const workers = isDatabaseConfigured()
    ? await getDb().select({
        id: users.id,
        name: users.name,
        email: users.email,
        active: users.active,
        createdAt: users.createdAt,
      }).from(users).where(eq(users.role, "PUNETORET")).orderBy(asc(users.name))
    : [];

  return (
    <AdminWorkersClient
      userName={session.name}
      userEmail={session.email}
      initialWorkers={workers}
    />
  );
}
