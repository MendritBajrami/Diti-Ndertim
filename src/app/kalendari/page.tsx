import type { Metadata } from "next";
import { asc, gte } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { projectCalendarEntries } from "@/db/schema";
import { ProjectCalendar } from "@/components/ProjectCalendar";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Kalendari i projekteve", description: "Shikoni periudhat e zëna dhe planifikoni përafërsisht fillimin e projektit tuaj." };

export default async function CalendarPage() {
  let entries: { id: number; startDate: string; endDate: string }[] = [];
  if (isDatabaseConfigured()) {
    const today = new Date().toISOString().slice(0, 10);
    entries = await getDb().select({ id: projectCalendarEntries.id, startDate: projectCalendarEntries.startDate, endDate: projectCalendarEntries.endDate })
      .from(projectCalendarEntries).where(gte(projectCalendarEntries.endDate, today)).orderBy(asc(projectCalendarEntries.startDate));
  }
  return <main className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
    <header className="mb-8 max-w-3xl"><p className="text-xs font-semibold tracking-[0.14em] text-brick uppercase">Planifikimi</p><h1 className="mt-3 font-[family-name:var(--font-manrope)] text-3xl font-bold text-charcoal sm:text-4xl">Kalendari i projekteve</h1><p className="mt-4 text-base leading-relaxed text-concrete">Shikoni kur ekipi është i angazhuar dhe merrni një ide të përafërt se kur mund të fillojë puna juaj.</p></header>
    <ProjectCalendar entries={entries} />
  </main>;
}
