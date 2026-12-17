import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { siteSettings } from "@/db/schema";
import { siteSettingsSchema } from "@/lib/validation";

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

  const db = getDb();
  const rows = await db.select().from(siteSettings).limit(1);
  return NextResponse.json({ settings: rows[0] ?? null });
}

export async function PUT(request: Request) {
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

  const parsed = siteSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Të dhënat nuk janë të vlefshme.",
      },
      { status: 400 }
    );
  }

  const db = getDb();
  const existing = await db.select().from(siteSettings).limit(1);

  const values = {
    phone: parsed.data.phone || null,
    whatsapp: parsed.data.whatsapp || null,
    email: parsed.data.email || null,
    location: parsed.data.location || null,
    serviceAreas: parsed.data.serviceAreas || null,
    hours: parsed.data.hours || null,
    mapsUrl: parsed.data.mapsUrl || null,
    updatedById: session.userId,
    updatedAt: new Date(),
  };

  if (existing[0]) {
    const updated = await db
      .update(siteSettings)
      .set(values)
      .where(eq(siteSettings.id, existing[0].id))
      .returning();
    return NextResponse.json({ ok: true, settings: updated[0] });
  }

  const inserted = await db.insert(siteSettings).values(values).returning();
  return NextResponse.json({ ok: true, settings: inserted[0] });
}
