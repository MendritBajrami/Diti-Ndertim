import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  getSessionCookieOptions,
  isAdminAuthConfigured,
  verifyAdminCredentials,
} from "@/lib/auth";
import { adminLoginSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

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

    if (!isAdminAuthConfigured()) {
      return NextResponse.json(
        {
          error:
            "Autentikimi i administratorit nuk është konfiguruar në variablat e mjedisit.",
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

    const valid = verifyAdminCredentials(
      parsed.data.email,
      parsed.data.password
    );
    if (!valid) {
      return NextResponse.json(
        { error: "Të dhënat e hyrjes nuk janë të sakta." },
        { status: 401 }
      );
    }

    const token = await createSessionToken(parsed.data.email);
    const response = NextResponse.json({ ok: true });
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
