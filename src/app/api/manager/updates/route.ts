import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { projects, projectTasks, projectUpdates } from "@/db/schema";
import { projectUpdateSchema } from "@/lib/validation";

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

    if (parsed.data.taskId) {
      const taskRows = await db
        .select({ id: projectTasks.id })
        .from(projectTasks)
        .where(
          and(
            eq(projectTasks.id, parsed.data.taskId),
            eq(projectTasks.projectId, parsed.data.projectId)
          )
        )
        .limit(1);

      if (taskRows.length === 0) {
        return NextResponse.json(
          { error: "Detyra nuk i përket këtij projekti." },
          { status: 400 }
        );
      }
    }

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
  } catch {
    return NextResponse.json(
      { error: "Gabim gjatë ruajtjes së raportit." },
      { status: 500 }
    );
  }
}
