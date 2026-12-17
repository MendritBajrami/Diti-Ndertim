import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { projects } from "@/db/schema";
import { projectSchema } from "@/lib/validation";

export async function POST(request: Request) {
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Formati i kërkesës nuk është i vlefshëm." },
      { status: 400 }
    );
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

  // Vetëm SUPERADMIN mund të publikojë ose arkivojë direkt
  if (
    session.role !== "SUPERADMIN" &&
    (parsed.data.publicationStatus === "PUBLISHED" ||
      parsed.data.publicationStatus === "ARCHIVED")
  ) {
    return NextResponse.json(
      { error: "Vetëm Superadmini mund ta publikojë projektin." },
      { status: 403 }
    );
  }

  try {
    const db = getDb();
    const created = await db
      .insert(projects)
      .values({
        title: parsed.data.title,
        slug: parsed.data.slug,
        category: parsed.data.category,
        location: parsed.data.location || null,
        description: parsed.data.description,
        completionYear: parsed.data.completionYear,
        images: parsed.data.images,
        operationalStatus: parsed.data.operationalStatus,
        publicationStatus: parsed.data.publicationStatus,
      })
      .returning();

    return NextResponse.json({ ok: true, project: created[0] }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error && error.message.toLowerCase().includes("unique")
        ? "Ekziston tashmë një projekt me këtë slug."
        : "Gabim gjatë ruajtjes së projektit.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
