import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { users, workerRequests } from "@/db/schema";
import { reviewWorkerRequestSchema } from "@/lib/validation";
import { escapeHtml, queueEmail } from "@/lib/email";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireRole(["SUPERADMIN"]);
  if (!session) {
    return NextResponse.json({ error: "Pa autorizim." }, { status: 403 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Databaza nuk është konfiguruar." }, { status: 503 });
  }

  const { id: rawId } = await params;
  const requestId = Number(rawId);
  if (!Number.isInteger(requestId) || requestId < 1) {
    return NextResponse.json({ error: "Kërkesa nuk u gjet." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Formati i kërkesës nuk është i vlefshëm." }, { status: 400 });
  }
  const parsed = reviewWorkerRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Të dhënat nuk janë të vlefshme." }, { status: 400 });
  }

  const db = getDb();
  const [workerRequest] = await db.select().from(workerRequests).where(and(
    eq(workerRequests.id, requestId),
    eq(workerRequests.status, "PENDING")
  )).limit(1);
  if (!workerRequest) {
    return NextResponse.json({ error: "Kërkesa nuk është më në pritje." }, { status: 404 });
  }

  if (parsed.data.status === "APPROVED" && workerRequest.action === "ADD") {
    if (!workerRequest.passwordHash) {
      return NextResponse.json({ error: "Kërkesës i mungon fjalëkalimi i sigurt." }, { status: 400 });
    }
    const [existing] = await db.select({
      id: users.id,
      name: users.name,
      role: users.role,
    }).from(users).where(eq(users.email, workerRequest.requestedEmail ?? "")).limit(1);

    if (!existing) {
      await db.insert(users).values({
        name: workerRequest.requestedName ?? "Punëtor",
        email: workerRequest.requestedEmail!,
        passwordHash: workerRequest.passwordHash,
        role: "PUNETORET",
        active: true,
        sessionVersion: 1,
      });
    } else if (
      existing.role !== "PUNETORET" ||
      existing.name !== workerRequest.requestedName
    ) {
      return NextResponse.json({ error: "Emaili i kërkuar është përdorur nga një llogari tjetër." }, { status: 409 });
    }
  }

  if (parsed.data.status === "APPROVED" && workerRequest.action === "REMOVE") {
    if (!workerRequest.workerId) {
      return NextResponse.json({ error: "Kërkesës i mungon punëtori." }, { status: 400 });
    }
    const [worker] = await db.select({
      id: users.id,
      role: users.role,
      active: users.active,
      sessionVersion: users.sessionVersion,
    })
      .from(users).where(eq(users.id, workerRequest.workerId)).limit(1);
    if (!worker || worker.role !== "PUNETORET") {
      return NextResponse.json({ error: "Llogaria nuk është më punëtore." }, { status: 409 });
    }
    if (worker.active) {
      await db.update(users).set({
        active: false,
        sessionVersion: worker.sessionVersion + 1,
        updatedAt: new Date(),
      }).where(eq(users.id, worker.id));
    }
  }

  const [updated] = await db.update(workerRequests).set({
    status: parsed.data.status,
    passwordHash: null,
    reviewedById: session.userId,
    reviewedAt: new Date(),
  }).where(and(
    eq(workerRequests.id, requestId),
    eq(workerRequests.status, "PENDING")
  )).returning({ id: workerRequests.id });

  if (!updated) {
    return NextResponse.json({ error: "Kërkesa u shqyrtua nga një administrator tjetër." }, { status: 409 });
  }
  const [manager] = await db.select({ email: users.email, name: users.name })
    .from(users).where(eq(users.id, workerRequest.managerId)).limit(1);
  if (manager?.email) {
    const workerLabel = workerRequest.action === "ADD"
      ? `${workerRequest.requestedName ?? "Punëtori"} (${workerRequest.requestedEmail ?? ""})`
      : `punëtori #${workerRequest.workerId ?? ""}`;
    try {
      await queueEmail({
        to: manager.email,
        subject: `Kërkesa për punëtor u ${parsed.data.status === "APPROVED" ? "aprovua" : "refuzua"}`,
        text: `Përshëndetje ${manager.name},\n\nKërkesa juaj për ${workerLabel} u ${parsed.data.status === "APPROVED" ? "aprovua" : "refuzua"} nga Superadmini.`,
        html: `<p>Përshëndetje ${escapeHtml(manager.name)},</p><p>Kërkesa juaj për <strong>${escapeHtml(workerLabel)}</strong> u ${parsed.data.status === "APPROVED" ? "aprovua" : "refuzua"} nga Superadmini.</p>`,
      });
    } catch {
      // Vendimi është ruajtur; emaili është njoftim ndihmës.
    }
  }
  return NextResponse.json({ ok: true });
}
