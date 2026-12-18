import { NextResponse } from "next/server";
import { deliverPendingEmails } from "@/lib/email";

export const maxDuration = 30;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return NextResponse.json({ error: "Cron secret is not configured." }, { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const result = await deliverPendingEmails(25);
  return NextResponse.json({ ok: true, ...result });
}
