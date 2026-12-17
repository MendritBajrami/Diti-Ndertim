import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { quoteRequests } from "@/db/schema";
import { quoteStatusSchema } from "@/lib/validation";

interface RouteContext {
  params: Promise<{ id: string }>;
}

function parseId(raw: string): number | null {
  const num = Number(raw);
  return Number.isInteger(num) && num > 0 ? num : null;
}

export async function PATCH(request: Request, context: RouteContext) {
  const session = await requireRole(["SUPERADMIN", "MENAGJERI"]);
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
  const numericId = parseId(id);
  if (!numericId) {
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

  const parsed = quoteStatusSchema.safeParse(
    (body as { status?: unknown })?.status
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Statusi i zgjedhur nuk është i vlefshëm." },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const updated = await db
      .update(quoteRequests)
      .set({
        status: parsed.data,
        updatedAt: new Date(),
      })
      .where(eq(quoteRequests.id, numericId))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json(
        { error: "Kërkesa nuk u gjet." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, quote: updated[0] });
  } catch {
    return NextResponse.json(
      { error: "Gabim gjatë përditësimit të statusit." },
      { status: 500 }
    );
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
  const numericId = parseId(id);
  if (!numericId) {
    return NextResponse.json(
      { error: "Identifikuesi nuk është i vlefshëm." },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const deleted = await db
      .delete(quoteRequests)
      .where(eq(quoteRequests.id, numericId))
      .returning({ id: quoteRequests.id });

    if (deleted.length === 0) {
      return NextResponse.json(
        { error: "Kërkesa nuk u gjet." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Gabim gjatë fshirjes së kërkesës." },
      { status: 500 }
    );
  }
}
