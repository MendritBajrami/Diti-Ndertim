"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, ExternalLink } from "lucide-react";
import type { UserRole } from "@/db/schema";

interface PortalHeaderProps {
  userName: string;
  userEmail: string;
  role: UserRole;
}

const ROLE_LABELS: Record<UserRole, string> = {
  SUPERADMIN: "Superadmin",
  MENAGJERI: "Menaxher",
  PUNETORET: "Punëtor",
};

export function PortalHeader({
  userName,
  userEmail,
  role,
}: PortalHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();

  const navItems =
    role === "SUPERADMIN"
      ? [
          { href: "/admin", label: "Kërkesat & Projektet" },
          { href: "/admin/kalendari", label: "Kalendari" },
          { href: "/admin/kontaktet", label: "Kontaktet" },
          { href: "/admin/sherbimet", label: "Shërbimet" },
          { href: "/admin/perdoruesit", label: "Përdoruesit" },
          { href: "/menagjeri", label: "Menaxheri" },
          { href: "/admin/punetoret", label: "Punëtorët" },
        ]
      : role === "MENAGJERI"
        ? [
            { href: "/menagjeri", label: "Paneli i Menaxherit" },
            { href: "/menagjeri/kalendari", label: "Kalendari" },
            { href: "/menagjeri/punetoret", label: "Punëtorët" },
          ]
        : [{ href: "/punetoret", label: "Detyrat e mia" }];

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <header className="border-b border-stone-line bg-surface">
      <div className="mx-auto max-w-[1240px] px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-sm bg-brick px-2 py-0.5 text-[10px] font-semibold tracking-[0.12em] text-white uppercase">
                {ROLE_LABELS[role]}
              </span>
              <span className="text-xs font-medium text-concrete">
                Diti Ndërtim
              </span>
            </div>
            <p className="mt-1 font-[family-name:var(--font-manrope)] text-lg font-bold text-charcoal">
              {userName}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="hidden text-xs text-concrete sm:inline">
              {userEmail}
            </span>
            <Link
              href="/"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-sm border border-stone-line px-3 py-1.5 text-xs font-semibold text-charcoal hover:border-charcoal"
            >
              <span>Faqja publike</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-sm bg-charcoal px-3 py-1.5 text-xs font-semibold text-white hover:bg-charcoal/90"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Dil</span>
            </button>
          </div>
        </div>

        <nav
          aria-label="Navigimi i portalit"
          className="mt-4 flex flex-wrap gap-1 border-t border-stone-line pt-3"
        >
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex min-h-[38px] items-center rounded-sm px-3 text-xs font-semibold transition-colors ${
                  isActive
                    ? "bg-charcoal text-white"
                    : "text-concrete hover:bg-stone-bg hover:text-charcoal"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
