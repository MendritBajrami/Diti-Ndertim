"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Phone, MessageSquare } from "lucide-react";

interface MobileQuickBarProps {
  phoneHref: string | null;
  whatsappHref: string | null;
}

export function MobileQuickBar({
  phoneHref,
  whatsappHref,
}: MobileQuickBarProps) {
  const pathname = usePathname();

  if (
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/menagjeri") ||
    pathname?.startsWith("/punetoret") ||
    pathname?.startsWith("/kerko-oferte")
  ) {
    return null;
  }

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
          Kërko projekt
        </Link>
      </div>
    </div>
  );
}
