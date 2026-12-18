import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { hashPassword, requireRole } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { users, workerRequests } from "@/db/schema";
import { reviewWorkerRequestSchema } from "@/lib/validation";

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
    if (!parsed.data.password || parsed.data.password.length < 10) {
      return NextResponse.json({ error: "Vendosni fjalëkalim me të paktën 10 karaktere për llogarinë e re." }, { status: 400 });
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
        passwordHash: hashPassword(parsed.data.password),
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
    reviewedById: session.userId,
    reviewedAt: new Date(),
  }).where(and(
    eq(workerRequests.id, requestId),
    eq(workerRequests.status, "PENDING")
  )).returning({ id: workerRequests.id });

  if (!updated) {
    return NextResponse.json({ error: "Kërkesa u shqyrtua nga një administrator tjetër." }, { status: 409 });
  }
  return NextResponse.json({ ok: true });
}
