import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { asc, desc, gte } from "drizzle-orm";
import { getSession } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { projectCalendarEntries, projectCalendarRequests, users } from "@/db/schema";
import { CalendarManagement } from "@/components/CalendarManagement";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Kalendari — Superadmin", robots: { index: false, follow: false } };

export default async function AdminCalendarPage() {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  if (session.role !== "SUPERADMIN") redirect(session.role === "MENAGJERI" ? "/menagjeri/kalendari" : "/punetoret");
  let entries: { id: number; startDate: string; endDate: string }[] = [];
  let requests: { id: number; entryId: number | null; action: "ADD" | "UPDATE" | "REMOVE"; startDate: string | null; endDate: string | null; status: "PENDING" | "APPROVED" | "REJECTED"; managerName: string; createdAt: Date }[] = [];
  if (isDatabaseConfigured()) {
    const db = getDb();
    const today = new Date().toISOString().slice(0, 10);
    const [entryRows, requestRows, people] = await Promise.all([
      db.select({ id: projectCalendarEntries.id, startDate: projectCalendarEntries.startDate, endDate: projectCalendarEntries.endDate }).from(projectCalendarEntries).where(gte(projectCalendarEntries.endDate, today)).orderBy(asc(projectCalendarEntries.startDate)),
      db.select().from(projectCalendarRequests).orderBy(desc(projectCalendarRequests.createdAt)),
      db.select({ id: users.id, name: users.name }).from(users),
    ]);
    const names = Object.fromEntries(people.map((person) => [person.id, person.name]));
    entries = entryRows;
    requests = requestRows.map((request) => ({ ...request, managerName: names[request.managerId] ?? "Menaxher" }));
  }
  return <main className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:px-8"><header className="mb-7"><p className="text-xs font-semibold tracking-[0.14em] text-brick uppercase">Paneli i superadminit</p><h1 className="mt-2 font-[family-name:var(--font-manrope)] text-2xl font-bold text-charcoal">Kalendari i projekteve</h1><p className="mt-2 text-sm text-concrete">Menaxhoni periudhat e zëna dhe shqyrtoni kërkesat e menaxherit.</p></header><CalendarManagement mode="admin" initialEntries={entries} initialRequests={requests} /></main>;
}
