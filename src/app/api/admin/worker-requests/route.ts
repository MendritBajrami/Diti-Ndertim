import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { users, workerRequests } from "@/db/schema";

export async function GET() {
  const session = await requireRole(["SUPERADMIN"]);
  if (!session) {
    return NextResponse.json({ error: "Pa autorizim." }, { status: 403 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Databaza nuk është konfiguruar." }, { status: 503 });
  }

  const db = getDb();
  const [requests, people] = await Promise.all([
    db.select().from(workerRequests).where(eq(workerRequests.status, "PENDING"))
      .orderBy(desc(workerRequests.createdAt)),
    db.select({ id: users.id, name: users.name }).from(users),
  ]);
  const nameById = Object.fromEntries(people.map((person) => [person.id, person.name]));
  return NextResponse.json({
    requests: requests.map((item) => ({
      id: item.id,
      action: item.action,
      managerId: item.managerId,
      managerName: nameById[item.managerId] ?? "Menaxher",
      workerId: item.workerId,
      workerName: item.workerId ? nameById[item.workerId] ?? "Punëtor" : null,
      requestedName: item.requestedName,
      requestedEmail: item.requestedEmail,
      status: item.status,
      createdAt: item.createdAt,
    })),
  });
}
