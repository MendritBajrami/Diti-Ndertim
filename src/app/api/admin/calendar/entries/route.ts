import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { projectCalendarEntries } from "@/db/schema";
import { projectCalendarRangeSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const session = await requireRole(["SUPERADMIN"]);
  if (!session) return NextResponse.json({ error: "Pa autorizim." }, { status: 403 });
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "Databaza nuk është konfiguruar." }, { status: 503 });
  const body = await request.json().catch(() => null);
  const parsed = projectCalendarRangeSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Datat nuk janë të vlefshme." }, { status: 400 });
  const [entry] = await getDb().insert(projectCalendarEntries).values({ ...parsed.data, createdById: session.userId, updatedById: session.userId }).returning();
  return NextResponse.json({ ok: true, entry }, { status: 201 });
}

export async function PATCH(request: Request) {
  const session = await requireRole(["SUPERADMIN"]);
  if (!session) return NextResponse.json({ error: "Pa autorizim." }, { status: 403 });
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "Databaza nuk është konfiguruar." }, { status: 503 });
  const body = await request.json().catch(() => null) as { id?: unknown; startDate?: unknown; endDate?: unknown } | null;
  const id = Number(body?.id);
  const parsed = projectCalendarRangeSchema.safeParse({ startDate: body?.startDate, endDate: body?.endDate });
  if (!Number.isInteger(id) || id < 1 || !parsed.success) return NextResponse.json({ error: parsed.success ? "Hyrja nuk është e vlefshme." : parsed.error.issues[0]?.message }, { status: 400 });
  const [entry] = await getDb().update(projectCalendarEntries).set({ ...parsed.data, updatedById: session.userId, updatedAt: new Date() }).where(eq(projectCalendarEntries.id, id)).returning();
  if (!entry) return NextResponse.json({ error: "Periudha nuk u gjet." }, { status: 404 });
  return NextResponse.json({ ok: true, entry });
}

export async function DELETE(request: Request) {
  const session = await requireRole(["SUPERADMIN"]);
  if (!session) return NextResponse.json({ error: "Pa autorizim." }, { status: 403 });
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "Databaza nuk është konfiguruar." }, { status: 503 });
  const body = await request.json().catch(() => null) as { id?: unknown } | null;
  const id = Number(body?.id);
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Hyrja nuk është e vlefshme." }, { status: 400 });
  await getDb().delete(projectCalendarEntries).where(eq(projectCalendarEntries.id, id));
  return NextResponse.json({ ok: true });
}
