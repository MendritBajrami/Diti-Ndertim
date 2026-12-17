import { asc } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { services, siteSettings } from "@/db/schema";
import {
  SERVICES,
  getSiteConfig,
  type ServiceItem,
} from "@/config/site";

function cleanValue(val: string | null | undefined): string | null {
  const trimmed = val?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : null;
}

export async function getDynamicSiteConfig() {
  const base = getSiteConfig();

  if (!isDatabaseConfigured()) {
    return base;
  }

  try {
    const db = getDb();
    const rows = await db.select().from(siteSettings).limit(1);
    const row = rows[0];
    if (!row) {
      return base;
    }

    const phone = cleanValue(row.phone) ?? base.contact.phone;
    const whatsappRaw = cleanValue(row.whatsapp) ?? base.contact.whatsappRaw;
    const email = cleanValue(row.email) ?? base.contact.email;
    const location = cleanValue(row.location) ?? base.contact.location;
    const serviceAreas =
      cleanValue(row.serviceAreas) ?? base.contact.serviceAreas;
    const hours = cleanValue(row.hours) ?? base.contact.hours;
    const mapsUrl = cleanValue(row.mapsUrl) ?? base.contact.mapsUrl;

    const phoneHref = phone
      ? `tel:${phone.replace(/[^\d+]/g, "")}`
      : null;
    const whatsappDigits = whatsappRaw
      ? whatsappRaw.replace(/[^\d]/g, "")
      : null;
    const whatsappHref =
      whatsappDigits && whatsappDigits.length >= 6
        ? `https://wa.me/${whatsappDigits}`
        : null;
    const emailHref = email ? `mailto:${email}` : null;

    return {
      ...base,
      contact: {
        phone,
        phoneHref,
        whatsappRaw,
        whatsappHref,
        email,
        emailHref,
        location,
        serviceAreas,
        hours,
        mapsUrl,
      },
    };
  } catch {
    return base;
  }
}

export async function getActiveServices(): Promise<ServiceItem[]> {
  if (!isDatabaseConfigured()) {
    return SERVICES;
  }

  try {
    const db = getDb();
    const rows = await db
      .select()
      .from(services)
      .orderBy(asc(services.sortOrder), asc(services.id));

    if (rows.length === 0) {
      return SERVICES;
    }

    return rows
      .filter((row) => row.active)
      .map((row) => ({
        slug: row.slug,
        code: row.code,
        title: row.title,
        shortDescription: row.shortDescription,
        fullDescription: row.fullDescription,
        scope: row.scope,
        suitableFor: row.suitableFor,
      }));
  } catch {
    return SERVICES;
  }
}

export async function getServiceTitleMap(): Promise<Record<string, string>> {
  const list = await getActiveServices();
  const map: Record<string, string> = {};
  for (const s of SERVICES) {
    map[s.slug] = s.title;
  }
  for (const s of list) {
    map[s.slug] = s.title;
  }
  return map;
}
