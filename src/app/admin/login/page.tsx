"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, Lock } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;

    setError(null);
    setLoading(true);

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        redirectTo?: string;
      } | null;

      if (!response.ok) {
        setError(data?.error ?? "Hyrja dështoi.");
        return;
      }

      router.push(data?.redirectTo ?? "/admin");
      router.refresh();
    } catch {
      setError("Gabim rrjeti gjatë hyrjes. Provoni përsëri.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-140px)] max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-sm border border-stone-line bg-surface p-6 sm:p-8">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-brick uppercase">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Qasje e mbrojtur</span>
        </div>
        <h1 className="mt-2 font-[family-name:var(--font-manrope)] text-2xl font-bold text-charcoal">
          Hyrja në Portal — Diti Ndërtim
        </h1>
        <p className="mt-2 text-sm text-concrete">
          Hyni me llogarinë tuaj të autorizuar (Superadmin, Menaxher ose
          Punëtor).
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-sm border border-brick bg-brick/5 p-3.5 text-sm text-charcoal"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-brick"
              aria-hidden="true"
            />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-sm font-semibold text-charcoal"
            >
              Emaili
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 block min-h-[44px] w-full rounded-sm border border-stone-line bg-white px-3.5 py-2 text-sm text-charcoal"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-sm font-semibold text-charcoal"
            >
              Fjalëkalimi
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 block min-h-[44px] w-full rounded-sm border border-stone-line bg-white px-3.5 py-2 text-sm text-charcoal"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center rounded-sm bg-brick px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brick-hover disabled:opacity-65"
          >
            {loading ? "Duke verifikuar..." : "Hyr në panel"}
          </button>
        </form>

        <div className="mt-4 text-center">
          <Link href="/admin/forgot-password" className="text-xs font-medium text-brick underline underline-offset-4">
            Keni harruar fjalëkalimin?
          </Link>
        </div>

        <div className="mt-6 border-t border-stone-line pt-4 text-center">
          <Link
            href="/"
            className="text-xs font-medium text-concrete hover:text-charcoal"
          >
            ← Kthehu te faqja publike
          </Link>
        </div>
      </div>
    </div>
  );
}
