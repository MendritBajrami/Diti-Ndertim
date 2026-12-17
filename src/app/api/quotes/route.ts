import { NextResponse } from "next/server";
import { getDb, isDatabaseConfigured } from "@/db";
import { quoteRequests } from "@/db/schema";
import { quoteRequestSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`quote:${ip}`, 5, 10 * 60 * 1000);

    if (!rate.allowed) {
      return NextResponse.json(
        {
          error:
            "Keni dërguar disa kërkesa brenda pak minutash. Ju lutemi provoni përsëri më vonë.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(rate.retryAfterSeconds),
          },
        }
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

    const parsed = quoteRequestSchema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      return NextResponse.json(
        {
          error: "Ju lutemi kontrolloni fushat e shënuara.",
          fieldErrors,
        },
        { status: 400 }
      );
    }

    // Honeypot anti-spam: nëse fusha e fshehur është plotësuar nga boti,
    // kthejmë sukses të rremë pa e ruajtur në databazë.
    if (parsed.data.website && parsed.data.website.trim().length > 0) {
      return NextResponse.json(
        {
          ok: true,
          message: "Kërkesa u pranua.",
        },
        { status: 201 }
      );
    }

    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        {
          error:
            "Shërbimi i ruajtjes së kërkesave nuk është konfiguruar ende. Ju lutemi kontaktoni drejtpërdrejt.",
        },
        { status: 503 }
      );
    }

    const db = getDb();
    await db.insert(quoteRequests).values({
      name: parsed.data.name,
      phone: parsed.data.phone,
      location: parsed.data.location,
      serviceType: parsed.data.serviceType,
      areaSqm: parsed.data.areaSqm || null,
      description: parsed.data.description,
      status: "NEW",
    });

    return NextResponse.json(
      {
        ok: true,
        message: "Kërkesa juaj për vlerësim u dërgua me sukses.",
      },
      { status: 201 }
    );
  } catch {
    // Mos regjistro numra telefoni, përshkrime ose stack trace në përgjigje publike
    return NextResponse.json(
      {
        error:
          "Ndodhi një gabim gjatë dërgimit të kërkesës. Ju lutemi provoni përsëri.",
      },
      { status: 500 }
    );
  }
}
