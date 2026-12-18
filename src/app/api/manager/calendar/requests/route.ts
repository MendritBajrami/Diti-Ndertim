import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { projectCalendarEntries, projectCalendarRequests } from "@/db/schema";
import { projectCalendarRequestSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const session = await requireRole(["MENAGJERI"]);
  if (!session) return NextResponse.json({ error: "Pa autorizim." }, { status: 403 });
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "Databaza nuk është konfiguruar." }, { status: 503 });
  const body = await request.json().catch(() => null);
  const parsed = projectCalendarRequestSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Kërkesa nuk është e vlefshme." }, { status: 400 });
  const db = getDb();
  let targetEntry: { id: number; startDate: string; endDate: string } | undefined;
  if (parsed.data.action !== "ADD") {
    [targetEntry] = await db.select({ id: projectCalendarEntries.id, startDate: projectCalendarEntries.startDate, endDate: projectCalendarEntries.endDate }).from(projectCalendarEntries).where(eq(projectCalendarEntries.id, parsed.data.entryId)).limit(1);
    if (!targetEntry) return NextResponse.json({ error: "Periudha nuk u gjet." }, { status: 404 });
  }
  const duplicate = await db.select({ id: projectCalendarRequests.id }).from(projectCalendarRequests).where(and(
    eq(projectCalendarRequests.managerId, session.userId),
    eq(projectCalendarRequests.status, "PENDING"),
    eq(projectCalendarRequests.action, parsed.data.action),
    parsed.data.action === "ADD" ? eq(projectCalendarRequests.startDate, parsed.data.startDate) : eq(projectCalendarRequests.entryId, parsed.data.entryId)
  )).limit(1);
  if (duplicate[0]) return NextResponse.json({ error: "Keni një kërkesë të ngjashme në pritje." }, { status: 409 });
  const [created] = await db.insert(projectCalendarRequests).values({
    managerId: session.userId,
    action: parsed.data.action,
    entryId: parsed.data.action === "ADD" ? null : parsed.data.entryId,
    startDate: parsed.data.action === "REMOVE" ? targetEntry?.startDate ?? null : parsed.data.startDate,
    endDate: parsed.data.action === "REMOVE" ? targetEntry?.endDate ?? null : parsed.data.endDate,
  }).returning();
  return NextResponse.json({ ok: true, request: created }, { status: 201 });
}
