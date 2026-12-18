"use client";

import { useState, type FormEvent } from "react";
import { UserPlus, UserRound, UserRoundX } from "lucide-react";
import { PortalHeader } from "@/components/PortalHeader";

interface WorkerAccount {
  id: number;
  name: string;
  email: string;
  active: boolean;
  createdAt: Date | string;
}

interface AdminWorkersClientProps {
  userName: string;
  userEmail: string;
  initialWorkers: WorkerAccount[];
}

export function AdminWorkersClient({
  userName,
  userEmail,
  initialWorkers,
}: AdminWorkersClientProps) {
  const [workers, setWorkers] = useState(initialWorkers);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role: "PUNETORET", active: true }),
      });
      const data = (await response.json().catch(() => null)) as {
        user?: WorkerAccount;
        error?: string;
      } | null;
      if (!response.ok || !data?.user) {
        setError(data?.error ?? "Llogaria e punëtorit nuk u krijua.");
        return;
      }
      setWorkers((current) => [...current, data.user!].sort((a, b) => a.name.localeCompare(b.name)));
      setName("");
      setEmail("");
      setPassword("");
      setFeedback("Llogaria e punëtorit u krijua.");
    } finally {
      setBusy(false);
    }
  }

  async function handleActiveChange(worker: WorkerAccount) {
    setBusyId(worker.id);
    setError(null);
    setFeedback(null);
    try {
      const response = await fetch(`/api/admin/users/${worker.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !worker.active }),
      });
      const data = (await response.json().catch(() => null)) as {
        user?: WorkerAccount;
        error?: string;
      } | null;
      if (!response.ok || !data?.user) {
        setError(data?.error ?? "Gjendja e llogarisë nuk u përditësua.");
        return;
      }
      setWorkers((current) => current.map((item) => item.id === worker.id ? data.user! : item));
      setFeedback(data.user.active ? "Llogaria u riaktivizua." : "Punëtori u çaktivizua; historiku dhe raportet u ruajtën.");
    } finally {
      setBusyId(null);
    }
  }

  const activeWorkers = workers.filter((worker) => worker.active);
  const inactiveWorkers = workers.filter((worker) => !worker.active);

  return (
    <div className="min-h-screen bg-stone-bg">
      <PortalHeader userName={userName} userEmail={userEmail} role="SUPERADMIN" />
      <main className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="border-b border-stone-line pb-6">
          <p className="text-xs font-semibold tracking-[0.14em] text-brick uppercase">Superadmin · Ekipi</p>
          <h1 className="mt-2 font-[family-name:var(--font-manrope)] text-2xl font-bold text-charcoal">Punëtorët</h1>
          <p className="mt-1 text-sm text-concrete">Menaxhoni drejtpërdrejt llogaritë e punëtorëve. Çaktivizimi mbyll hyrjen dhe ruan historikun e projekteve.</p>
        </div>

        {feedback && <p role="status" className="mt-5 rounded-sm border border-charcoal bg-surface px-4 py-3 text-sm">{feedback}</p>}
        {error && <p role="alert" className="mt-5 rounded-sm border border-brick bg-brick/5 px-4 py-3 text-sm text-brick">{error}</p>}

        <section className="mt-6 rounded-sm border border-stone-line bg-surface p-5">
          <h2 className="font-[family-name:var(--font-manrope)] text-lg font-bold text-charcoal">Shto punëtor</h2>
          <form onSubmit={handleCreate} className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-charcoal">Emri i plotë
              <input required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5 block min-h-[42px] w-full rounded-sm border border-stone-line bg-white px-3 text-sm font-normal" />
            </label>
            <label className="text-xs font-semibold text-charcoal">Emaili
              <input required type="email" maxLength={160} value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1.5 block min-h-[42px] w-full rounded-sm border border-stone-line bg-white px-3 text-sm font-normal" />
            </label>
            <label className="text-xs font-semibold text-charcoal sm:col-span-2">Fjalëkalimi (minimum 10 karaktere)
              <input required type="password" minLength={10} maxLength={200} value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1.5 block min-h-[42px] w-full rounded-sm border border-stone-line bg-white px-3 text-sm font-normal sm:max-w-md" />
            </label>
            <div className="sm:col-span-2">
              <button type="submit" disabled={busy} className="inline-flex min-h-[42px] items-center gap-2 rounded-sm bg-brick px-4 text-xs font-semibold text-white disabled:opacity-60">
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                {busy ? "Duke krijuar..." : "Krijo llogarinë"}
              </button>
            </div>
          </form>
        </section>

        <section className="mt-8">
          <h2 className="font-[family-name:var(--font-manrope)] text-lg font-bold text-charcoal">Punëtorët aktivë ({activeWorkers.length})</h2>
          <WorkerList workers={activeWorkers} busyId={busyId} onActiveChange={handleActiveChange} />
        </section>

        {inactiveWorkers.length > 0 && (
          <section className="mt-8">
            <h2 className="font-[family-name:var(--font-manrope)] text-lg font-bold text-charcoal">Llogaritë e çaktivizuara ({inactiveWorkers.length})</h2>
            <WorkerList workers={inactiveWorkers} busyId={busyId} onActiveChange={handleActiveChange} />
          </section>
        )}
      </main>
    </div>
  );
}

function WorkerList({
  workers,
  busyId,
  onActiveChange,
}: {
  workers: WorkerAccount[];
  busyId: number | null;
  onActiveChange: (worker: WorkerAccount) => void;
}) {
  if (workers.length === 0) {
    return <p className="mt-3 rounded-sm border border-stone-line bg-surface p-5 text-sm text-concrete">Nuk ka llogari në këtë listë.</p>;
  }
  return (
    <ul className="mt-3 space-y-3">
      {workers.map((worker) => (
        <li key={worker.id} className="flex flex-col justify-between gap-3 rounded-sm border border-stone-line bg-surface p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <UserRound className="mt-1 h-5 w-5 text-brick" aria-hidden="true" />
            <div>
              <p className="font-semibold text-charcoal">{worker.name}</p>
              <p className="text-xs text-concrete">{worker.email}</p>
            </div>
          </div>
          <button type="button" onClick={() => onActiveChange(worker)} disabled={busyId === worker.id} className={`inline-flex min-h-[38px] items-center justify-center gap-2 rounded-sm border px-3 text-xs font-semibold disabled:opacity-50 ${worker.active ? "border-brick text-brick" : "border-charcoal text-charcoal"}`}>
            <UserRoundX className="h-4 w-4" aria-hidden="true" />
            {busyId === worker.id ? "Duke ruajtur..." : worker.active ? "Çaktivizo punëtorin" : "Riaktivizo"}
          </button>
        </li>
      ))}
    </ul>
  );
}
