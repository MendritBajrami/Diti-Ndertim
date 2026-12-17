import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { desc } from "drizzle-orm";
import { getDefaultPortalForRole, getSession } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { users } from "@/db/schema";
import {
  AdminUsersClient,
  type PublicUserRow,
} from "@/components/AdminUsersClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Përdoruesit & Rolet — Superadmin",
  robots: { index: false, follow: false },
};

export default async function AdminUsersPage() {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  if (session.role !== "SUPERADMIN") {
    redirect(getDefaultPortalForRole(session.role));
  }

  let rows: PublicUserRow[] = [];
  if (isDatabaseConfigured()) {
    const db = getDb();
    rows = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        active: users.active,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(desc(users.createdAt));
  }

  return (
    <AdminUsersClient
      currentUserId={session.userId}
      userName={session.name}
      userEmail={session.email}
      initialUsers={rows}
    />
  );
}
