import { randomBytes, createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { passwordResetTokens, users } from "@/db/schema";
import { passwordResetRequestSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { escapeHtml, queueEmail } from "@/lib/email";

export async function POST(request: Request) {
  const rate = checkRateLimit(`password-reset:${getClientIp(request)}`, 3, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Ju lutemi provoni përsëri më vonë." }, {
      status: 429,
      headers: { "Retry-After": String(rate.retryAfterSeconds) },
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Formati nuk është i vlefshëm." }, { status: 400 });
  }
  const parsed = passwordResetRequestSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Shkruani një email të vlefshëm." }, { status: 400 });

  const genericMessage = "Nëse emaili i përket një llogarie aktive të stafit, do të merrni një lidhje për rivendosjen e fjalëkalimit.";
  if (!isDatabaseConfigured()) return NextResponse.json({ ok: true, message: genericMessage });

  try {
    const db = getDb();
    const [user] = await db.select({ id: users.id, name: users.name, email: users.email })
      .from(users).where(and(eq(users.email, parsed.data.email), eq(users.active, true))).limit(1);
    if (user) {
      const now = new Date();
      const token = randomBytes(32).toString("hex");
      const tokenHash = createHash("sha256").update(token).digest("hex");
      await db.update(passwordResetTokens).set({ usedAt: now }).where(eq(passwordResetTokens.userId, user.id));
      await db.insert(passwordResetTokens).values({
        userId: user.id,
        tokenHash,
        expiresAt: new Date(now.getTime() + 48 * 60 * 60 * 1000),
      });

      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";
      const resetUrl = new URL(`/admin/reset-password?token=${token}`, siteUrl).toString();
      await queueEmail({
        to: user.email,
        subject: "Rivendos fjalëkalimin — Diti Ndërtim",
        text: `Përshëndetje ${user.name},\n\nPër të rivendosur fjalëkalimin e llogarisë së stafit, hapni këtë lidhje brenda 48 orëve:\n${resetUrl}\n\nNëse nuk e kërkuat këtë, shpërfilleni këtë email.`,
        html: `<p>Përshëndetje ${escapeHtml(user.name)},</p><p>Kërkuat rivendosjen e fjalëkalimit për llogarinë e stafit në Diti Ndërtim.</p><p><a href="${escapeHtml(resetUrl)}">Rivendos fjalëkalimin</a> (lidhja skadon pas 48 orësh dhe përdoret vetëm një herë).</p><p>Nëse nuk e kërkuat këtë, shpërfilleni këtë email.</p>`,
      });
    }
  } catch {
    // Përgjigjja publike mbetet e njëjtë për të mos zbuluar nëse llogaria ekziston.
  }

  return NextResponse.json({ ok: true, message: genericMessage });
}
