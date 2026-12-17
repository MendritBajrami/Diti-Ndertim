import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { asc } from "drizzle-orm";
import { getDefaultPortalForRole, getSession } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { services, type ServiceRecord } from "@/db/schema";
import { SERVICES } from "@/config/site";
import { AdminServicesClient } from "@/components/AdminServicesClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shërbimet — Superadmin",
  robots: { index: false, follow: false },
};

export default async function AdminServicesPage() {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  if (session.role !== "SUPERADMIN") {
    redirect(getDefaultPortalForRole(session.role));
  }

  let rows: ServiceRecord[] = [];
  if (isDatabaseConfigured()) {
    const db = getDb();
    rows = await db
      .select()
      .from(services)
      .orderBy(asc(services.sortOrder), asc(services.id));

    if (rows.length === 0) {
      rows = await db
        .insert(services)
        .values(
          SERVICES.map((s, idx) => ({
            code: s.code,
            slug: s.slug,
            title: s.title,
            shortDescription: s.shortDescription,
            fullDescription: s.fullDescription,
            scope: s.scope,
            suitableFor: s.suitableFor,
            sortOrder: idx + 1,
            active: true,
          }))
        )
        .returning();
    }
  }

  return (
    <AdminServicesClient
      userName={session.name}
      userEmail={session.email}
      initialServices={rows}
    />
  );
}
