import { NextResponse } from "next/server";
import { getDb, isDatabaseConfigured } from "@/db";
import { quoteRequests } from "@/db/schema";
import { quoteRequestSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { escapeHtml, getNotificationEmail, queueEmail } from "@/lib/email";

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
    const [savedQuote] = await db.insert(quoteRequests).values({
      name: parsed.data.name,
      email: parsed.data.email || null,
      phone: parsed.data.phone,
      location: parsed.data.location,
      serviceType: parsed.data.serviceType,
      areaSqm: parsed.data.areaSqm || null,
      description: parsed.data.description,
      status: "NEW",
    }).returning({ id: quoteRequests.id });

    let emailQueued = false;
    const notifyEmail = getNotificationEmail();
    try {
      if (notifyEmail) {
        await queueEmail({
          to: notifyEmail,
          subject: `Kërkesë e re për projekt #${savedQuote.id}`,
          text: `Kërkesë e re nga ${parsed.data.name}\nTelefoni: ${parsed.data.phone}\nEmaili: ${parsed.data.email || "Nuk është dhënë"}\nLokacioni: ${parsed.data.location}\nLloji i punës: ${parsed.data.serviceType}\nSipërfaqja: ${parsed.data.areaSqm || "Nuk është dhënë"}\n\nPërshkrimi i punës:\n${parsed.data.description}`,
          html: `<h2>Kërkesë e re për projekt #${savedQuote.id}</h2><p><strong>${escapeHtml(parsed.data.name)}</strong></p><p>Telefoni: ${escapeHtml(parsed.data.phone)}<br>Emaili: ${escapeHtml(parsed.data.email || "Nuk është dhënë")}<br>Lokacioni: ${escapeHtml(parsed.data.location)}<br><strong>Lloji i punës:</strong> ${escapeHtml(parsed.data.serviceType)}<br>Sipërfaqja: ${escapeHtml(parsed.data.areaSqm || "Nuk është dhënë")}</p><p><strong>Përshkrimi i punës:</strong><br>${escapeHtml(parsed.data.description).replace(/\n/g, "<br>")}</p>`,
        });
        emailQueued = true;
      }
      if (parsed.data.email) {
        await queueEmail({
          to: parsed.data.email,
          subject: "E pranuam kërkesën tuaj — Diti Ndërtim",
          text: `Përshëndetje ${parsed.data.name},\n\nKërkesa juaj për projekt u regjistrua me sukses. Ekipi ynë do ta shqyrtojë dhe do t'ju kontaktojë.\n\nDiti Ndërtim`,
          html: `<p>Përshëndetje ${escapeHtml(parsed.data.name)},</p><p>Kërkesa juaj për projekt u regjistrua me sukses. Ekipi ynë do ta shqyrtojë dhe do t'ju kontaktojë.</p><p>Diti Ndërtim</p>`,
        });
      }
    } catch {
      // Kërkesa është ruajtur; dështimi i emailit nuk e humb atë nga paneli.
    }

    return NextResponse.json(
      {
        ok: true,
        message: "Kërkesa juaj për projekt u dërgua me sukses.",
        emailQueued,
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
