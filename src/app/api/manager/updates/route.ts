import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { projectUpdates } from "@/db/schema";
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
