import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { projects } from "@/db/schema";
import {
  projectOperationalStatusSchema,
  projectPublicationStatusSchema,
  projectSchema,
} from "@/lib/validation";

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

  // Ndryshim i shpejtë i statusit të publikimit — VETËM SUPERADMIN
  if (
    Object.keys(body).length === 1 &&
    typeof body.publicationStatus === "string"
  ) {
    const pubParsed = projectPublicationStatusSchema.safeParse(
      body.publicationStatus
    );
    if (!pubParsed.success) {
      return NextResponse.json(
        { error: "Statusi i publikimit nuk është i vlefshëm." },
        { status: 400 }
      );
    }

    if (
      session.role !== "SUPERADMIN" &&
      pubParsed.data !== "PENDING_REVIEW" &&
      pubParsed.data !== "DRAFT"
    ) {
      return NextResponse.json(
        { error: "Vetëm Superadmini mund të publikojë ose arkivojë projekte." },
        { status: 403 }
      );
    }

    const updated = await db
      .update(projects)
      .set({ publicationStatus: pubParsed.data, updatedAt: new Date() })
      .where(eq(projects.id, numericId))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json(
        { error: "Projekti nuk u gjet." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, project: updated[0] });
  }

  // Ndryshim i shpejtë i statusit operacional — SUPERADMIN ose MENAGJERI
  if (
    Object.keys(body).length === 1 &&
    typeof body.operationalStatus === "string"
  ) {
    const opParsed = projectOperationalStatusSchema.safeParse(
      body.operationalStatus
    );
    if (!opParsed.success) {
      return NextResponse.json(
        { error: "Statusi operacional nuk është i vlefshëm." },
        { status: 400 }
      );
    }

    const updated = await db
      .update(projects)
      .set({ operationalStatus: opParsed.data, updatedAt: new Date() })
      .where(eq(projects.id, numericId))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json(
        { error: "Projekti nuk u gjet." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, project: updated[0] });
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

  if (
    session.role !== "SUPERADMIN" &&
    (parsed.data.publicationStatus === "PUBLISHED" ||
      parsed.data.publicationStatus === "ARCHIVED")
  ) {
    return NextResponse.json(
      { error: "Vetëm Superadmini mund të publikojë ose arkivojë projekte." },
      { status: 403 }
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
        operationalStatus: parsed.data.operationalStatus,
        publicationStatus: parsed.data.publicationStatus,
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
  } catch (error) {
    const msg = error instanceof Error ? error.message.toLowerCase() : "";
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? String((error as { code?: unknown }).code)
        : "";

    if (
      code === "23503" ||
      msg.includes("foreign key") ||
      msg.includes("violates")
    ) {
      return NextResponse.json(
        {
          error:
            "Projekti nuk mund të fshihet sepse ka detyra, caktime ose raporte të lidhura. Arkivojeni në vend të fshirjes.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Gabim gjatë fshirjes së projektit." },
      { status: 500 }
    );
  }
}
