import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { projectAssignments, projectTasks } from "@/db/schema";
import { workerTaskStatusSchema } from "@/lib/validation";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const session = await requireRole(["SUPERADMIN", "MENAGJERI", "PUNETORET"]);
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
  const taskId = Number(id);
  if (!Number.isInteger(taskId) || taskId <= 0) {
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

  const parsed = workerTaskStatusSchema.safeParse(
    (body as { status?: unknown })?.status
  );
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          "Punëtori mund ta kalojë detyrën vetëm në TODO, IN_PROGRESS ose READY_FOR_REVIEW.",
      },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const taskRows = await db
      .select()
      .from(projectTasks)
      .where(eq(projectTasks.id, taskId))
      .limit(1);

    const task = taskRows[0];
    if (!task) {
      return NextResponse.json(
        { error: "Detyra nuk u gjet." },
        { status: 404 }
      );
    }

    // Për rolin PUNETORET: verifiko që detyra i është caktuar atij DHE ka caktim aktiv në projekt
    if (session.role === "PUNETORET") {
      if (task.assignedToId !== session.userId) {
        return NextResponse.json(
          { error: "Nuk keni leje për këtë detyrë." },
          { status: 403 }
        );
      }
      const assignment = await db
        .select({ id: projectAssignments.id })
        .from(projectAssignments)
        .where(
          and(
            eq(projectAssignments.projectId, task.projectId),
            eq(projectAssignments.workerId, session.userId),
            eq(projectAssignments.active, true)
          )
        )
        .limit(1);

      if (assignment.length === 0) {
        return NextResponse.json(
          { error: "Nuk jeni i caktuar aktivisht në këtë projekt." },
          { status: 403 }
        );
      }
    }

    const updated = await db
      .update(projectTasks)
      .set({ status: parsed.data, updatedAt: new Date() })
      .where(eq(projectTasks.id, taskId))
      .returning();

    return NextResponse.json({ ok: true, task: updated[0] });
  } catch {
    return NextResponse.json(
      { error: "Gabim gjatë përditësimit të detyrës." },
      { status: 500 }
    );
  }
}
