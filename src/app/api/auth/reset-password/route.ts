import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { passwordResetTokens, users } from "@/db/schema";
import { passwordResetCompleteSchema } from "@/lib/validation";
import { hashPassword } from "@/lib/auth";

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "Shërbimi nuk është i disponueshëm." }, { status: 503 });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Formati nuk është i vlefshëm." }, { status: 400 });
  }
  const parsed = passwordResetCompleteSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Të dhënat nuk janë të vlefshme." }, { status: 400 });

  const tokenHash = createHash("sha256").update(parsed.data.token).digest("hex");
  const db = getDb();
  const now = new Date();
  const [reset] = await db.select({ id: passwordResetTokens.id, userId: passwordResetTokens.userId })
    .from(passwordResetTokens).where(and(
      eq(passwordResetTokens.tokenHash, tokenHash),
      gt(passwordResetTokens.expiresAt, now),
      isNull(passwordResetTokens.usedAt)
    )).limit(1);
  if (!reset) return NextResponse.json({ error: "Lidhja ka skaduar ose është përdorur. Kërkoni një lidhje të re." }, { status: 400 });

  const [consumed] = await db.update(passwordResetTokens).set({ usedAt: now }).where(and(
    eq(passwordResetTokens.id, reset.id),
    isNull(passwordResetTokens.usedAt),
    gt(passwordResetTokens.expiresAt, now)
  )).returning({ id: passwordResetTokens.id });
  if (!consumed) return NextResponse.json({ error: "Lidhja është përdorur tashmë. Kërkoni një të re." }, { status: 400 });

  const [updated] = await db.update(users).set({
    passwordHash: hashPassword(parsed.data.password),
    sessionVersion: sql`${users.sessionVersion} + 1`,
    updatedAt: now,
  }).where(and(eq(users.id, reset.userId), eq(users.active, true)))
    .returning({ id: users.id });
  if (!updated) return NextResponse.json({ error: "Llogaria nuk është aktive." }, { status: 400 });
  return NextResponse.json({ ok: true });
}
