import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { hashPassword, requireRole } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { users } from "@/db/schema";
import { createUserSchema } from "@/lib/validation";

export async function GET() {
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

  const db = getDb();
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      active: users.active,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    })
    .from(users)
    .orderBy(desc(users.createdAt));

  return NextResponse.json({ users: rows });
}

export async function POST(request: Request) {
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Formati i kërkesës nuk është i vlefshëm." },
      { status: 400 }
    );
  }

  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Të dhënat nuk janë të vlefshme.",
      },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const created = await db
      .insert(users)
      .values({
        name: parsed.data.name,
        email: parsed.data.email,
        passwordHash: hashPassword(parsed.data.password),
        role: parsed.data.role,
        active: parsed.data.active,
        sessionVersion: 1,
      })
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        active: users.active,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      });

    return NextResponse.json({ ok: true, user: created[0] }, { status: 201 });
  } catch (error) {
    const msg =
      error instanceof Error && error.message.toLowerCase().includes("unique")
        ? "Ekziston tashmë një llogari me këtë email."
        : "Gabim gjatë krijimit të llogarisë.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
