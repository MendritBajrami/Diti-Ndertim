import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { services } from "@/db/schema";
import { serviceSchema } from "@/lib/validation";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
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

  const { id } = await context.params;
  const serviceId = Number(id);
  if (!Number.isInteger(serviceId) || serviceId <= 0) {
    return NextResponse.json(
      { error: "Identifikuesi nuk është i vlefshëm." },
      { status: 400 }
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
    const db = getDb();
    const updated = await db
      .update(services)
      .set({
        ...parsed.data,
        updatedAt: new Date(),
      })
      .where(eq(services.id, serviceId))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json(
        { error: "Shërbimi nuk u gjet." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, service: updated[0] });
  } catch (error) {
    const msg =
      error instanceof Error && error.message.toLowerCase().includes("unique")
        ? "Ekziston tashmë një shërbim me këtë slug."
        : "Gabim gjatë përditësimit të shërbimit.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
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

  const { id } = await context.params;
  const serviceId = Number(id);
  if (!Number.isInteger(serviceId) || serviceId <= 0) {
    return NextResponse.json(
      { error: "Identifikuesi nuk është i vlefshëm." },
      { status: 400 }
    );
  }

  const db = getDb();
  const deleted = await db
    .delete(services)
    .where(eq(services.id, serviceId))
    .returning({ id: services.id });

  if (deleted.length === 0) {
    return NextResponse.json(
      { error: "Shërbimi nuk u gjet." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true });
}
