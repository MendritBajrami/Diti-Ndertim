"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

export function ResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError("Fjalëkalimet nuk përputhen.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Fjalëkalimi nuk u ndryshua.");
      setMessage("Fjalëkalimi u ndryshua. Tani mund të hyni me fjalëkalimin e ri.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Fjalëkalimi nuk u ndryshua.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-140px)] max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-sm border border-stone-line bg-surface p-6 sm:p-8">
        <h1 className="font-[family-name:var(--font-manrope)] text-2xl font-bold text-charcoal">Vendosni fjalëkalim të ri</h1>
        {!token ? <p role="alert" className="mt-4 text-sm text-brick">Lidhja nuk është e vlefshme. Kërkoni një lidhje të re.</p> : message ? <p role="status" className="mt-4 text-sm text-charcoal">{message}</p> : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block text-sm font-semibold text-charcoal">Fjalëkalimi i ri (minimum 10 karaktere)
              <input type="password" required minLength={10} maxLength={200} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1.5 block min-h-[44px] w-full rounded-sm border border-stone-line bg-white px-3.5 text-sm font-normal" />
            </label>
            <label className="block text-sm font-semibold text-charcoal">Përsërit fjalëkalimin
              <input type="password" required minLength={10} maxLength={200} autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="mt-1.5 block min-h-[44px] w-full rounded-sm border border-stone-line bg-white px-3.5 text-sm font-normal" />
            </label>
            {error && <p role="alert" className="text-sm text-brick">{error}</p>}
            <button disabled={loading} className="min-h-[44px] w-full rounded-sm bg-brick px-5 text-sm font-semibold text-white disabled:opacity-60">{loading ? "Duke ruajtur..." : "Ndrysho fjalëkalimin"}</button>
          </form>
        )}
        <p className="mt-6 border-t border-stone-line pt-4 text-center"><Link href="/admin/login" className="text-xs font-medium text-concrete hover:text-charcoal">← Kthehu te hyrja</Link></p>
      </div>
    </div>
  );
}
