import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getAdminSession } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { projects } from "@/db/schema";
import { projectSchema } from "@/lib/validation";

interface RouteContext {
  params: Promise<{ id: string }>;
}

function parseId(raw: string): number | null {
  const num = Number(raw);
  return Number.isInteger(num) && num > 0 ? num : null;
}

export async function PATCH(request: Request, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Pa autorizim." }, { status: 401 });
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

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Formati i kërkesës nuk është i vlefshëm." },
      { status: 400 }
    );
  }

  const db = getDb();

  // Lejo ndryshim të shpejtë vetëm të statusit `published`
  if (
    Object.keys(body).length === 1 &&
    typeof body.published === "boolean"
  ) {
    try {
      const updated = await db
        .update(projects)
        .set({ published: body.published, updatedAt: new Date() })
        .where(eq(projects.id, numericId))
        .returning();

      if (updated.length === 0) {
        return NextResponse.json(
          { error: "Projekti nuk u gjet." },
          { status: 404 }
        );
      }

      return NextResponse.json({ ok: true, project: updated[0] });
    } catch {
      return NextResponse.json(
        { error: "Gabim gjatë përditësimit të statusit." },
        { status: 500 }
      );
    }
  }

  const parsed = projectSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return NextResponse.json(
      { error: "Kontrolloni fushat e projektit.", fieldErrors },
      { status: 400 }
    );
  }

  try {
    const updated = await db
      .update(projects)
      .set({
        title: parsed.data.title,
        slug: parsed.data.slug,
        category: parsed.data.category,
        location: parsed.data.location || null,
        description: parsed.data.description,
        completionYear: parsed.data.completionYear,
        images: parsed.data.images,
        published: parsed.data.published,
        updatedAt: new Date(),
      })
      .where(eq(projects.id, numericId))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json(
        { error: "Projekti nuk u gjet." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, project: updated[0] });
  } catch (error) {
    const message =
      error instanceof Error && error.message.toLowerCase().includes("unique")
        ? "Ekziston tashmë një projekt me këtë slug."
        : "Gabim gjatë përditësimit të projektit.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Pa autorizim." }, { status: 401 });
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
      .delete(projects)
      .where(eq(projects.id, numericId))
      .returning({ id: projects.id });

    if (deleted.length === 0) {
      return NextResponse.json(
        { error: "Projekti nuk u gjet." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Gabim gjatë fshirjes së projektit." },
      { status: 500 }
    );
  }
}
