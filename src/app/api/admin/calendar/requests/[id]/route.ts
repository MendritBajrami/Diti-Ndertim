import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { projectCalendarEntries, projectCalendarRequests } from "@/db/schema";
import { reviewWorkerRequestSchema } from "@/lib/validation";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await requireRole(["SUPERADMIN"]);
  if (!session) return NextResponse.json({ error: "Pa autorizim." }, { status: 403 });
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "Databaza nuk është konfiguruar." }, { status: 503 });
  const { id: rawId } = await context.params;
  const id = Number(rawId);
  const body = await request.json().catch(() => null);
  const parsed = reviewWorkerRequestSchema.safeParse(body);
  if (!Number.isInteger(id) || id < 1 || !parsed.success) return NextResponse.json({ error: "Shqyrtimi nuk është i vlefshëm." }, { status: 400 });
  const db = getDb();
  const [item] = await db.select().from(projectCalendarRequests).where(eq(projectCalendarRequests.id, id)).limit(1);
  if (!item) return NextResponse.json({ error: "Kërkesa nuk u gjet." }, { status: 404 });
  if (item.status !== "PENDING") return NextResponse.json({ error: "Kjo kërkesë është shqyrtuar më parë." }, { status: 409 });
  let affectedEntry: typeof projectCalendarEntries.$inferSelect | null = null;
  if (parsed.data.status === "APPROVED") {
    if (item.action === "ADD") {
      if (!item.startDate || !item.endDate) return NextResponse.json({ error: "Datat e kërkesës mungojnë." }, { status: 409 });
      [affectedEntry] = await db.insert(projectCalendarEntries).values({ startDate: item.startDate, endDate: item.endDate, createdById: item.managerId, updatedById: session.userId }).returning();
    } else if (item.action === "UPDATE") {
      if (!item.entryId || !item.startDate || !item.endDate) return NextResponse.json({ error: "Periudha ose datat mungojnë." }, { status: 409 });
      [affectedEntry] = await db.update(projectCalendarEntries).set({ startDate: item.startDate, endDate: item.endDate, updatedById: session.userId, updatedAt: new Date() }).where(eq(projectCalendarEntries.id, item.entryId)).returning();
      if (!affectedEntry) return NextResponse.json({ error: "Periudha nuk ekziston më." }, { status: 409 });
    } else {
      if (!item.entryId) return NextResponse.json({ error: "Periudha nuk ekziston më." }, { status: 409 });
      const [deleted] = await db.delete(projectCalendarEntries).where(eq(projectCalendarEntries.id, item.entryId)).returning({ id: projectCalendarEntries.id });
      if (!deleted) return NextResponse.json({ error: "Periudha nuk ekziston më." }, { status: 409 });
    }
  }
  const [updated] = await db.update(projectCalendarRequests).set({ status: parsed.data.status, reviewedById: session.userId, reviewedAt: new Date() }).where(eq(projectCalendarRequests.id, id)).returning();
  return NextResponse.json({ ok: true, request: updated, entry: affectedEntry });
}
