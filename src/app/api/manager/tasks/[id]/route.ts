import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { projectTasks } from "@/db/schema";
import { taskStatusSchema } from "@/lib/validation";

interface RouteContext {
  params: Promise<{ id: string }>;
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

  const parsed = taskStatusSchema.safeParse(
    (body as { status?: unknown })?.status
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Statusi i detyrës nuk është i vlefshëm." },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const updated = await db
      .update(projectTasks)
      .set({ status: parsed.data, updatedAt: new Date() })
      .where(eq(projectTasks.id, taskId))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json(
        { error: "Detyra nuk u gjet." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, task: updated[0] });
  } catch {
    return NextResponse.json(
      { error: "Gabim gjatë përditësimit të detyrës." },
      { status: 500 }
    );
  }
}
