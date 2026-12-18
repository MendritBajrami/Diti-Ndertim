import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { and, eq, lte, lt } from "drizzle-orm";
import nodemailer from "nodemailer";
import { getDb } from "@/db";
import { emailOutbox } from "@/db/schema";

export interface OutgoingEmail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_APP_PASSWORD?.trim());
}

export function getNotificationEmail(): string {
  return process.env.NOTIFICATION_EMAIL?.trim() || process.env.ADMIN_EMAIL?.trim() || process.env.SMTP_USER?.trim() || "";
}

export async function sendEmail(message: OutgoingEmail): Promise<boolean> {
  if (!isEmailConfigured()) return false;

  const port = Number(process.env.SMTP_PORT || "465");
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST?.trim() || "smtp.gmail.com",
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER!.trim(),
      pass: process.env.SMTP_APP_PASSWORD!.replace(/\s/g, ""),
    },
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 10000,
  });

  await transporter.sendMail({
    from: process.env.EMAIL_FROM?.trim() || `Diti Ndërtim <${process.env.SMTP_USER!.trim()}>`,
    ...message,
  });
  return true;
}

function payloadKey(): Buffer {
  const secret = process.env.AUTH_SECRET?.trim();
  if (!secret) throw new Error("AUTH_SECRET mungon për mbrojtjen e radhës së email-eve.");
  return createHash("sha256").update(secret).digest();
}

function encryptPayload(message: OutgoingEmail): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", payloadKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(message), "utf8"),
    cipher.final(),
  ]);
  return [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString("base64url")).join(".");
}

function decryptPayload(payload: string): OutgoingEmail {
  const [ivText, tagText, encryptedText] = payload.split(".");
  if (!ivText || !tagText || !encryptedText) throw new Error("Email queue payload is invalid.");
  const decipher = createDecipheriv("aes-256-gcm", payloadKey(), Buffer.from(ivText, "base64url"));
  decipher.setAuthTag(Buffer.from(tagText, "base64url"));
  const plain = Buffer.concat([
    decipher.update(Buffer.from(encryptedText, "base64url")),
    decipher.final(),
  ]).toString("utf8");
  return JSON.parse(plain) as OutgoingEmail;
}

async function deliverOutboxItem(id: number): Promise<boolean> {
  if (!isEmailConfigured()) return false;
  const db = getDb();
  const now = new Date();
  const [item] = await db.update(emailOutbox).set({
    status: "PROCESSING",
    lockedAt: now,
  }).where(and(
    eq(emailOutbox.id, id),
    eq(emailOutbox.status, "PENDING"),
    lte(emailOutbox.nextAttemptAt, now)
  )).returning({
    encryptedPayload: emailOutbox.encryptedPayload,
    attempts: emailOutbox.attempts,
  });
  if (!item) return false;

  try {
    await sendEmail(decryptPayload(item.encryptedPayload));
    await db.update(emailOutbox).set({
      status: "SENT",
      sentAt: new Date(),
      lockedAt: null,
      lastError: null,
    }).where(and(eq(emailOutbox.id, id), eq(emailOutbox.status, "PROCESSING")));
    return true;
  } catch (error) {
    const nextAttemptAt = new Date(Date.now() + Math.min(24 * 60 * 60 * 1000, 60_000 * 2 ** Math.min(item.attempts, 10)));
    await db.update(emailOutbox).set({
      status: "PENDING",
      attempts: item.attempts + 1,
      nextAttemptAt,
      lockedAt: null,
      lastError: error instanceof Error ? error.name.slice(0, 200) : "DeliveryError",
    }).where(and(eq(emailOutbox.id, id), eq(emailOutbox.status, "PROCESSING")));
    return false;
  }
}

export async function queueEmail(message: OutgoingEmail): Promise<{ id: number; sent: boolean }> {
  const db = getDb();
  const [queued] = await db.insert(emailOutbox).values({
    encryptedPayload: encryptPayload(message),
  }).returning({ id: emailOutbox.id });
  const sent = await deliverOutboxItem(queued.id);
  if (sent) await deliverPendingEmails(10);
  return { id: queued.id, sent };
}

export async function deliverPendingEmails(limit = 25): Promise<{ attempted: number; sent: number }> {
  if (!isEmailConfigured()) return { attempted: 0, sent: 0 };
  const db = getDb();
  const now = new Date();
  await db.delete(emailOutbox).where(and(
    eq(emailOutbox.status, "SENT"),
    lt(emailOutbox.sentAt, new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000))
  ));
  await db.update(emailOutbox).set({ status: "PENDING", lockedAt: null })
    .where(and(eq(emailOutbox.status, "PROCESSING"), lt(emailOutbox.lockedAt, new Date(now.getTime() - 15 * 60 * 1000))));
  const due = await db.select({ id: emailOutbox.id }).from(emailOutbox).where(and(
    eq(emailOutbox.status, "PENDING"),
    lte(emailOutbox.nextAttemptAt, now)
  )).orderBy(emailOutbox.createdAt).limit(limit);
  let sent = 0;
  for (const item of due) {
    if (await deliverOutboxItem(item.id)) sent += 1;
  }
  return { attempted: due.length, sent };
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]!);
}
