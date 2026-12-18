"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";

const NAV_LINKS = [
  { href: "/", label: "Ballina" },
  { href: "/sherbimet", label: "Shërbimet" },
  { href: "/projektet", label: "Projektet" },
  { href: "/kalendari", label: "Kalendari" },
  { href: "/rreth-nesh", label: "Rreth nesh" },
  { href: "/kontakt", label: "Kontakt" },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/menagjeri") ||
    pathname?.startsWith("/punetoret")
  ) {
    return null;
  }

  return (
    <header className="sticky top-0 z-40 border-b border-stone-line bg-stone-bg/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1240px] items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group flex flex-col leading-none"
          onClick={() => setMobileOpen(false)}
        >
          <span className="font-[family-name:var(--font-manrope)] text-lg font-bold tracking-tight text-charcoal sm:text-xl">
            Diti Ndërtim
          </span>
          <span className="mt-0.5 text-[11px] font-medium tracking-[0.14em] text-concrete uppercase">
            Safet Bajrami
          </span>
        </Link>

        <nav
          aria-label="Navigimi kryesor"
          className="hidden items-center gap-7 md:flex"
        >
          {NAV_LINKS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`text-sm font-medium transition-colors ${
                  isActive
                    ? "text-brick"
                    : "text-charcoal hover:text-brick"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/kerko-oferte"
            className="inline-flex min-h-[40px] items-center justify-center rounded-sm bg-brick px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brick-hover"
          >
            Kërko projekt
          </Link>
          <Link
            href="/admin/login"
            className="text-sm font-medium text-concrete transition-colors hover:text-brick"
          >
            Hyrja për ekipin
          </Link>
        </nav>

        <button
          type="button"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-stone-line bg-surface text-charcoal md:hidden"
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileOpen ? "Mbyll menynë" : "Hap menynë"}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Navigimi në telefon"
          className="border-t border-stone-line bg-surface px-4 py-4 md:hidden"
        >
          <ul className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname?.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={`flex min-h-[44px] items-center rounded-sm px-3 text-base font-medium transition-colors ${
                      isActive
                        ? "bg-stone-bg text-brick"
                        : "text-charcoal hover:bg-stone-bg"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
            <li className="pt-2">
              <Link
                href="/kerko-oferte"
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] w-full items-center justify-center rounded-sm bg-brick px-4 py-2.5 text-base font-semibold text-white transition-colors hover:bg-brick-hover"
              >
                Kërko projekt
              </Link>
            </li>
            <li>
              <Link
                href="/admin/login"
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center rounded-sm px-3 text-base font-medium text-concrete hover:bg-stone-bg hover:text-brick"
              >
                Hyrja për ekipin
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
