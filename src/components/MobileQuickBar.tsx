"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Phone, MessageSquare } from "lucide-react";

/**
 * Shfaqet në mobile VETËM kur janë konfiguruar të dhëna reale kontakti (telefon ose WhatsApp),
 * në mënyrë që të mos krijohen lidhje jo-funksionale ose të rreme.
 */
export function MobileQuickBar() {
  const pathname = usePathname();
  const phone = process.env.NEXT_PUBLIC_COMPANY_PHONE?.trim();
  const whatsapp = process.env.NEXT_PUBLIC_COMPANY_WHATSAPP?.trim();

  if (pathname?.startsWith("/admin") || pathname?.startsWith("/kerko-oferte")) {
    return null;
  }

  const phoneHref = phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : null;
  const whatsappDigits = whatsapp ? whatsapp.replace(/[^\d]/g, "") : null;
  const whatsappHref =
    whatsappDigits && whatsappDigits.length >= 6
      ? `https://wa.me/${whatsappDigits}`
      : null;

  if (!phoneHref && !whatsappHref) {
    return null;
  }

  return (
    <div
      aria-label="Veprime të shpejta kontakti"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-line bg-surface/95 px-3 py-2 backdrop-blur-sm md:hidden"
    >
      <div className="mx-auto flex max-w-md items-center gap-2">
        {phoneHref && (
          <a
            href={phoneHref}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-sm border border-stone-line bg-stone-bg px-3 text-sm font-semibold text-charcoal"
          >
            <Phone className="h-4 w-4 text-brick" aria-hidden="true" />
            <span>Telefono</span>
          </a>
        )}
        {whatsappHref && (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-sm border border-stone-line bg-stone-bg px-3 text-sm font-semibold text-charcoal"
          >
            <MessageSquare className="h-4 w-4 text-brick" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>
        )}
        <Link
          href="/kerko-oferte"
          className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-sm bg-brick px-3 text-sm font-semibold text-white hover:bg-brick-hover"
        >
          Vlerësim
        </Link>
      </div>
    </div>
  );
}
