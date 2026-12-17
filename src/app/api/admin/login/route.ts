import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  getDefaultPortalForRole,
  getSessionCookieOptions,
  verifyEnvOwnerCredentials,
  verifyPasswordHash,
} from "@/lib/auth";
import { adminLoginSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getDb, isDatabaseConfigured } from "@/db";
import { users } from "@/db/schema";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`admin-login:${ip}`, 5, 15 * 60 * 1000);

    if (!rate.allowed) {
      return NextResponse.json(
        {
          error:
            "Shumë tentativa hyrjeje. Ju lutemi prisni disa minuta para se të provoni përsëri.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    if (!process.env.AUTH_SECRET?.trim() || !isDatabaseConfigured()) {
      return NextResponse.json(
        {
          error:
            "Autentikimi ose databaza nuk janë konfiguruar në variablat e mjedisit.",
        },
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

    const parsed = adminLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Shkruani emailin dhe fjalëkalimin." },
        { status: 400 }
      );
    }

    const db = getDb();
    const existingRows = await db
      .select()
      .from(users)
      .where(eq(users.email, parsed.data.email))
      .limit(1);

    let user = existingRows[0];

    // Bootstrap i sigurt i pronarit të parë (SUPERADMIN) nga env nëse nuk ekziston ende në tabelën users
    if (!user) {
      const existingSuperadmins = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.role, "SUPERADMIN"))
        .limit(1);

      if (
        existingSuperadmins.length === 0 &&
        verifyEnvOwnerCredentials(parsed.data.email, parsed.data.password)
      ) {
        const passwordHash = process.env.ADMIN_PASSWORD_HASH!.trim();
        const inserted = await db
          .insert(users)
          .values({
            name: "Safet Bajrami",
            email: parsed.data.email,
            passwordHash,
            role: "SUPERADMIN",
            active: true,
            sessionVersion: 1,
          })
          .returning();
        user = inserted[0];
      }
    } else {
      if (
        !user.active ||
        !verifyPasswordHash(parsed.data.password, user.passwordHash)
      ) {
        return NextResponse.json(
          { error: "Të dhënat e hyrjes nuk janë të sakta." },
          { status: 401 }
        );
      }
    }

    if (!user || !user.active) {
      return NextResponse.json(
        { error: "Të dhënat e hyrjes nuk janë të sakta." },
        { status: 401 }
      );
    }

    const token = await createSessionToken({
      userId: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      sessionVersion: user.sessionVersion,
    });

    const redirectTo = getDefaultPortalForRole(user.role);
    const response = NextResponse.json({
      ok: true,
      role: user.role,
      redirectTo,
    });
    response.cookies.set(
      SESSION_COOKIE_NAME,
      token,
      getSessionCookieOptions()
    );

    return response;
  } catch {
    return NextResponse.json(
      { error: "Ndodhi një gabim gjatë hyrjes." },
      { status: 500 }
    );
  }
}
