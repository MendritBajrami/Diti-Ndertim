import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { services } from "@/db/schema";
import { SERVICES } from "@/config/site";
import { serviceSchema } from "@/lib/validation";

async function ensureDefaultServicesSeeded() {
  const db = getDb();
  const existing = await db.select({ id: services.id }).from(services).limit(1);
  if (existing.length === 0) {
    await db.insert(services).values(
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
    );
  }
}

export async function GET() {
  const session = await requireRole(["SUPERADMIN"]);
  if (!session) {
    return NextResponse.json({ error: "Pa autorizim." }, { status: 403 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Databaza nuk është konfiguruar." },
      { status: 503 }
    );
  }

  await ensureDefaultServicesSeeded();
  const db = getDb();
  const rows = await db
    .select()
    .from(services)
    .orderBy(asc(services.sortOrder), asc(services.id));

  return NextResponse.json({ services: rows });
}

export async function POST(request: Request) {
  const session = await requireRole(["SUPERADMIN"]);
  if (!session) {
    return NextResponse.json({ error: "Pa autorizim." }, { status: 403 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Databaza nuk është konfiguruar." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Formati i kërkesës nuk është i vlefshëm." },
      { status: 400 }
    );
  }

  const parsed = serviceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Të dhënat nuk janë të vlefshme.",
      },
      { status: 400 }
    );
  }

  try {
    await ensureDefaultServicesSeeded();
    const db = getDb();
    const inserted = await db
      .insert(services)
      .values(parsed.data)
      .returning();

    return NextResponse.json(
      { ok: true, service: inserted[0] },
      { status: 201 }
    );
  } catch (error) {
    const msg =
      error instanceof Error && error.message.toLowerCase().includes("unique")
        ? "Ekziston tashmë një shërbim me këtë slug."
        : "Gabim gjatë shtimit të shërbimit.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
