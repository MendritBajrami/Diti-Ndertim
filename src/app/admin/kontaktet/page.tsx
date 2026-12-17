import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getDefaultPortalForRole, getSession } from "@/lib/auth";
import { getDynamicSiteConfig } from "@/lib/site-data";
import { AdminContactsClient } from "@/components/AdminContactsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kontaktet — Superadmin",
  robots: { index: false, follow: false },
};

export default async function AdminContactsPage() {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  if (session.role !== "SUPERADMIN") {
    redirect(getDefaultPortalForRole(session.role));
  }

  const site = await getDynamicSiteConfig();

  return (
    <AdminContactsClient
      userName={session.name}
      userEmail={session.email}
      initial={{
        phone: site.contact.phone ?? "",
        whatsapp: site.contact.whatsappRaw ?? "",
        email: site.contact.email ?? "",
        location: site.contact.location ?? "",
        serviceAreas: site.contact.serviceAreas ?? "",
        hours: site.contact.hours ?? "",
        mapsUrl: site.contact.mapsUrl ?? "",
      }}
    />
  );
}
