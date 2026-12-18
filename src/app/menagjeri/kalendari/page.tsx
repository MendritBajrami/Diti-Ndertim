import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { asc, desc, eq, gte } from "drizzle-orm";
import { getSession } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { projectCalendarEntries, projectCalendarRequests } from "@/db/schema";
import { CalendarManagement } from "@/components/CalendarManagement";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Kalendari — Menaxher", robots: { index: false, follow: false } };

export default async function ManagerCalendarPage() {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  if (session.role === "SUPERADMIN") redirect("/admin/kalendari");
  if (session.role !== "MENAGJERI") redirect("/punetoret");
  let entries: { id: number; startDate: string; endDate: string }[] = [];
  let requests: { id: number; entryId: number | null; action: "ADD" | "UPDATE" | "REMOVE"; startDate: string | null; endDate: string | null; status: "PENDING" | "APPROVED" | "REJECTED"; createdAt: Date }[] = [];
  if (isDatabaseConfigured()) {
    const db = getDb();
    const today = new Date().toISOString().slice(0, 10);
    const [entryRows, requestRows] = await Promise.all([
      db.select({ id: projectCalendarEntries.id, startDate: projectCalendarEntries.startDate, endDate: projectCalendarEntries.endDate }).from(projectCalendarEntries).where(gte(projectCalendarEntries.endDate, today)).orderBy(asc(projectCalendarEntries.startDate)),
      db.select().from(projectCalendarRequests).where(eq(projectCalendarRequests.managerId, session.userId)).orderBy(desc(projectCalendarRequests.createdAt)),
    ]);
    entries = entryRows;
    requests = requestRows;
  }
  return <main className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:px-8"><header className="mb-7"><p className="text-xs font-semibold tracking-[0.14em] text-brick uppercase">Paneli i menaxherit</p><h1 className="mt-2 font-[family-name:var(--font-manrope)] text-2xl font-bold text-charcoal">Kalendari i projekteve</h1><p className="mt-2 text-sm text-concrete">Dërgoni kërkesë te superadmini për të shtuar, ndryshuar ose hequr periudha.</p></header><CalendarManagement mode="manager" initialEntries={entries} initialRequests={requests} /></main>;
}
