import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { projects, projectTasks, users } from "@/db/schema";
import { projectTaskSchema } from "@/lib/validation";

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

  const parsed = projectTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Të dhënat e detyrës nuk janë të vlefshme.",
      },
      { status: 400 }
    );
  }

  try {
    const db = getDb();

    const projectRows = await db
      .select({ id: projects.id })
      .from(projects)
      .where(eq(projects.id, parsed.data.projectId))
      .limit(1);

    if (projectRows.length === 0) {
      return NextResponse.json(
        { error: "Projekti nuk u gjet." },
        { status: 404 }
      );
    }

    if (parsed.data.assignedToId) {
      const workerRows = await db
        .select({ id: users.id, role: users.role, active: users.active })
        .from(users)
        .where(eq(users.id, parsed.data.assignedToId))
        .limit(1);
      const worker = workerRows[0];
      if (!worker || !worker.active || worker.role !== "PUNETORET") {
        return NextResponse.json(
          { error: "Punëtori i zgjedhur nuk është aktiv." },
          { status: 400 }
        );
      }
    }

    const inserted = await db
      .insert(projectTasks)
      .values({
        projectId: parsed.data.projectId,
        title: parsed.data.title,
        description: parsed.data.description,
        status: parsed.data.status,
        assignedToId: parsed.data.assignedToId ?? null,
        createdById: session.userId,
      })
      .returning();

    return NextResponse.json({ ok: true, task: inserted[0] }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Gabim gjatë shtimit të detyrës." },
      { status: 500 }
    );
  }
}
