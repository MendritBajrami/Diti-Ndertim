"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/auth/password-reset-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = await response.json() as { message?: string; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Kërkesa nuk u dërgua.");
      setMessage(result.message ?? "Nëse emaili i përket një llogarie aktive të stafit, do të merrni një lidhje.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Nuk u dërgua kërkesa.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-140px)] max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-sm border border-stone-line bg-surface p-6 sm:p-8">
        <p className="text-xs font-semibold tracking-[0.14em] text-brick uppercase">Llogaria e stafit</p>
        <h1 className="mt-2 font-[family-name:var(--font-manrope)] text-2xl font-bold text-charcoal">Rivendos fjalëkalimin</h1>
        <p className="mt-2 text-sm text-concrete">Shkruani emailin e llogarisë së stafit. Do t&apos;ju dërgojmë lidhje rivendosjeje nëse llogaria është aktive.</p>
        {error && <p role="alert" className="mt-4 rounded-sm border border-brick p-3 text-sm text-brick">{error}</p>}
        {message ? <p role="status" className="mt-5 rounded-sm border border-stone-line p-4 text-sm text-charcoal">{message}</p> : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <label htmlFor="reset-email" className="block text-sm font-semibold text-charcoal">Emaili
              <input id="reset-email" type="email" required maxLength={160} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1.5 block min-h-[44px] w-full rounded-sm border border-stone-line bg-white px-3.5 text-sm font-normal" />
            </label>
            <button disabled={loading} className="min-h-[44px] w-full rounded-sm bg-brick px-5 text-sm font-semibold text-white disabled:opacity-60">{loading ? "Duke dërguar..." : "Dërgo lidhjen"}</button>
          </form>
        )}
        <p className="mt-6 border-t border-stone-line pt-4 text-center"><Link href="/admin/login" className="text-xs font-medium text-concrete hover:text-charcoal">← Kthehu te hyrja</Link></p>
      </div>
    </div>
  );
}
