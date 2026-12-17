import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { projectAssignments, projectUpdates } from "@/db/schema";
import { projectUpdateSchema, workerUpdateTypeSchema } from "@/lib/validation";

export async function POST(request: Request) {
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Formati i kërkesës nuk është i vlefshëm." },
      { status: 400 }
    );
  }

  const parsed = projectUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Raporti nuk është i vlefshëm.",
      },
      { status: 400 }
    );
  }

  if (session.role === "PUNETORET") {
    const allowedType = workerUpdateTypeSchema.safeParse(parsed.data.type);
    if (!allowedType.success) {
      return NextResponse.json(
        { error: "Lloji i raportit nuk lejohet për punëtorin." },
        { status: 403 }
      );
    }

    const db = getDb();
    const assignment = await db
      .select({ id: projectAssignments.id })
      .from(projectAssignments)
      .where(
        and(
          eq(projectAssignments.projectId, parsed.data.projectId),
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

  const db = getDb();
  const inserted = await db
    .insert(projectUpdates)
    .values({
      projectId: parsed.data.projectId,
      taskId: parsed.data.taskId ?? null,
      authorId: session.userId,
      type: parsed.data.type,
      content: parsed.data.content,
      images: parsed.data.images ?? [],
    })
    .returning();

  return NextResponse.json({ ok: true, update: inserted[0] }, { status: 201 });
}
