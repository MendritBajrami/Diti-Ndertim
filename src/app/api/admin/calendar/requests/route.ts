import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { projectCalendarRequests, users } from "@/db/schema";

export async function GET() {
  const session = await requireRole(["SUPERADMIN"]);
  if (!session) return NextResponse.json({ error: "Pa autorizim." }, { status: 403 });
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "Databaza nuk është konfiguruar." }, { status: 503 });
  const db = getDb();
  const [requests, people] = await Promise.all([
    db.select().from(projectCalendarRequests).orderBy(desc(projectCalendarRequests.createdAt)),
    db.select({ id: users.id, name: users.name }).from(users),
  ]);
  const names = Object.fromEntries(people.map((person) => [person.id, person.name]));
  return NextResponse.json({ requests: requests.map((item) => ({ ...item, managerName: names[item.managerId] ?? "Menaxher" })) });
}
