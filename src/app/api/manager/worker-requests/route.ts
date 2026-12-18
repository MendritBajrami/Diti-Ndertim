import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { hashPassword, requireRole } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { users, workerRequests } from "@/db/schema";
import { createWorkerRequestSchema } from "@/lib/validation";
import { escapeHtml, getNotificationEmail, queueEmail } from "@/lib/email";

export async function POST(request: Request) {
  const session = await requireRole(["MENAGJERI"]);
  if (!session) {
    return NextResponse.json({ error: "Pa autorizim." }, { status: 403 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Databaza nuk është konfiguruar." }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Formati i kërkesës nuk është i vlefshëm." }, { status: 400 });
  }

  const parsed = createWorkerRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Kërkesa nuk është e vlefshme." }, { status: 400 });
  }

  const db = getDb();
  const duplicate = parsed.data.action === "ADD"
    ? await db.select({ id: workerRequests.id }).from(workerRequests).where(and(
        eq(workerRequests.managerId, session.userId),
        eq(workerRequests.action, "ADD"),
        eq(workerRequests.requestedEmail, parsed.data.email),
        eq(workerRequests.status, "PENDING")
      )).limit(1)
    : await db.select({ id: workerRequests.id }).from(workerRequests).where(and(
        eq(workerRequests.managerId, session.userId),
        eq(workerRequests.action, "REMOVE"),
        eq(workerRequests.workerId, parsed.data.workerId),
        eq(workerRequests.status, "PENDING")
      )).limit(1);

  if (duplicate[0]) {
    return NextResponse.json({ error: "Keni dërguar tashmë një kërkesë të njëjtë në pritje." }, { status: 409 });
  }

  if (parsed.data.action === "ADD") {
    const existingUser = await db.select({ id: users.id }).from(users)
      .where(eq(users.email, parsed.data.email)).limit(1);
    if (existingUser[0]) {
      return NextResponse.json({ error: "Ekziston tashmë një llogari me këtë email." }, { status: 409 });
    }

    const [created] = await db.insert(workerRequests).values({
      managerId: session.userId,
      action: "ADD",
      requestedName: parsed.data.name,
      requestedEmail: parsed.data.email,
      passwordHash: hashPassword(parsed.data.password),
    }).returning({
      id: workerRequests.id,
      managerId: workerRequests.managerId,
      action: workerRequests.action,
      requestedName: workerRequests.requestedName,
      requestedEmail: workerRequests.requestedEmail,
      status: workerRequests.status,
      createdAt: workerRequests.createdAt,
    });
    let emailSent = false;
    const notificationEmail = getNotificationEmail();
    if (notificationEmail) {
      try {
        await queueEmail({
          to: notificationEmail,
          subject: "Kërkesë e re për punëtor",
          text: `Menaxheri ${session.name} kërkoi shtimin e punëtorit ${parsed.data.name} (${parsed.data.email}). Hyni në panelin Superadmin për ta shqyrtuar.`,
          html: `<p>Menaxheri <strong>${escapeHtml(session.name)}</strong> kërkoi shtimin e punëtorit <strong>${escapeHtml(parsed.data.name)}</strong> (${escapeHtml(parsed.data.email)}).</p><p>Hyni në panelin Superadmin për ta shqyrtuar.</p>`,
        });
        emailSent = true;
      } catch {
        // Kërkesa është ruajtur në panel edhe nëse SMTP nuk është i disponueshëm.
      }
    }
    return NextResponse.json({ ok: true, request: created, emailSent }, { status: 201 });
  }

  const [worker] = await db.select({ id: users.id, name: users.name }).from(users).where(and(
    eq(users.id, parsed.data.workerId),
    eq(users.role, "PUNETORET"),
    eq(users.active, true)
  )).limit(1);
  if (!worker) {
    return NextResponse.json({ error: "Punëtori aktiv nuk u gjet." }, { status: 404 });
  }

  const [created] = await db.insert(workerRequests).values({
    managerId: session.userId,
    action: "REMOVE",
    workerId: worker.id,
  }).returning({
    id: workerRequests.id,
    managerId: workerRequests.managerId,
    action: workerRequests.action,
    workerId: workerRequests.workerId,
    status: workerRequests.status,
    createdAt: workerRequests.createdAt,
  });
  let emailSent = false;
  const notificationEmail = getNotificationEmail();
  if (notificationEmail) {
    try {
      await queueEmail({
        to: notificationEmail,
        subject: "Kërkesë e re për largim punëtori",
        text: `Menaxheri ${session.name} kërkoi largimin e punëtorit ${worker.name}. Hyni në panelin Superadmin për ta shqyrtuar.`,
        html: `<p>Menaxheri <strong>${escapeHtml(session.name)}</strong> kërkoi largimin e punëtorit <strong>${escapeHtml(worker.name)}</strong>.</p><p>Hyni në panelin Superadmin për ta shqyrtuar.</p>`,
      });
      emailSent = true;
    } catch {
      // Kërkesa është ruajtur në panel edhe nëse SMTP nuk është i disponueshëm.
    }
  }
  return NextResponse.json({ ok: true, request: created, emailSent }, { status: 201 });
}

export async function GET() {
  const session = await requireRole(["MENAGJERI"]);
  if (!session) {
    return NextResponse.json({ error: "Pa autorizim." }, { status: 403 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Databaza nuk është konfiguruar." }, { status: 503 });
  }

  const db = getDb();
  const rows = await db.select().from(workerRequests).where(and(
    eq(workerRequests.managerId, session.userId),
    eq(workerRequests.status, "PENDING")
  )).orderBy(desc(workerRequests.createdAt));
  return NextResponse.json({
    requests: rows.map(({ id, managerId, action, workerId, requestedName, requestedEmail, status, reviewedById, reviewedAt, createdAt }) => ({
      id, managerId, action, workerId, requestedName, requestedEmail, status, reviewedById, reviewedAt, createdAt,
    })),
  });
}
