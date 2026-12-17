import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { hashPassword, requireRole } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { users } from "@/db/schema";
import { updateUserSchema } from "@/lib/validation";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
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
  const userId = Number(id);
  if (!Number.isInteger(userId) || userId <= 0) {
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

  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Të dhënat nuk janë të vlefshme.",
      },
      { status: 400 }
    );
  }

  // Parandalo që Superadmini të çaktivizojë ose ulë rolin e vetvetes
  if (userId === session.userId) {
    if (parsed.data.active === false) {
      return NextResponse.json(
        { error: "Nuk mund ta çaktivizoni llogarinë tuaj aktive." },
        { status: 400 }
      );
    }
    if (parsed.data.role && parsed.data.role !== "SUPERADMIN") {
      return NextResponse.json(
        { error: "Nuk mund ta ndryshoni rolin tuaj nga Superadmin." },
        { status: 400 }
      );
    }
  }

  const db = getDb();
  const existingRows = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  const existing = existingRows[0];
  if (!existing) {
    return NextResponse.json(
      { error: "Përdoruesi nuk u gjet." },
      { status: 404 }
    );
  }

  const roleChanged =
    parsed.data.role !== undefined && parsed.data.role !== existing.role;
  const activeChanged =
    parsed.data.active !== undefined &&
    parsed.data.active !== existing.active;
  const passwordChanged = Boolean(
    parsed.data.password && parsed.data.password.length >= 10
  );

  // Rrit sessionVersion sa herë çaktivizohet llogaria ose ndryshohet roli/fjalëkalimi
  const nextSessionVersion =
    roleChanged || activeChanged || passwordChanged
      ? existing.sessionVersion + 1
      : existing.sessionVersion;

  const updated = await db
    .update(users)
    .set({
      name: parsed.data.name ?? existing.name,
      role: parsed.data.role ?? existing.role,
      active: parsed.data.active ?? existing.active,
      passwordHash: passwordChanged
        ? hashPassword(parsed.data.password!)
        : existing.passwordHash,
      sessionVersion: nextSessionVersion,
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId))
    .returning({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      active: users.active,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    });

  return NextResponse.json({ ok: true, user: updated[0] });
}
