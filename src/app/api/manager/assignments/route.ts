import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { projectAssignments, projects, users } from "@/db/schema";
import { projectAssignmentSchema } from "@/lib/validation";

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

  const parsed = projectAssignmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Të dhënat e caktimit nuk janë të vlefshme." },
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

    // Caktimi lejohet vetëm për punëtorë aktivë të krijuar nga Superadmini
    const workerRows = await db
      .select({ id: users.id, role: users.role, active: users.active })
      .from(users)
      .where(eq(users.id, parsed.data.workerId))
      .limit(1);

    const worker = workerRows[0];
    if (!worker || !worker.active || worker.role !== "PUNETORET") {
      return NextResponse.json(
        { error: "Mund të caktohen vetëm llogari aktive të punëtorëve." },
        { status: 400 }
      );
    }

    const existing = await db
      .select()
      .from(projectAssignments)
      .where(
        and(
          eq(projectAssignments.projectId, parsed.data.projectId),
          eq(projectAssignments.workerId, parsed.data.workerId)
        )
      )
      .limit(1);

    if (existing[0]) {
      const updated = await db
        .update(projectAssignments)
        .set({
          active: parsed.data.active,
          assignedById: session.userId,
          updatedAt: new Date(),
        })
        .where(eq(projectAssignments.id, existing[0].id))
        .returning();

      return NextResponse.json({ ok: true, assignment: updated[0] });
    }

    const inserted = await db
      .insert(projectAssignments)
      .values({
        projectId: parsed.data.projectId,
        workerId: parsed.data.workerId,
        assignedById: session.userId,
        active: parsed.data.active,
      })
      .returning();

    return NextResponse.json(
      { ok: true, assignment: inserted[0] },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Gabim gjatë caktimit të punëtorit." },
      { status: 500 }
    );
  }
}
