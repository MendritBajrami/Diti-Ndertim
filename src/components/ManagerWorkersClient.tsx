"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Plus, UserRound, UserRoundX } from "lucide-react";
import { PortalHeader } from "@/components/PortalHeader";
import { RequestCategory } from "@/components/RequestCategory";

interface ManagerWorkerRequest {
  id: number;
  action: "ADD" | "REMOVE";
  workerId: number | null;
  requestedName: string | null;
  requestedEmail: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
}

interface ManagerWorkersClientProps {
  userName: string;
  userEmail: string;
  workers: { id: number; name: string; email: string }[];
  pendingRequests: ManagerWorkerRequest[];
}

export function ManagerWorkersClient({
  userName,
  userEmail,
  workers,
  pendingRequests,
}: ManagerWorkersClientProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [busyWorkerId, setBusyWorkerId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pendingRemovalIds = new Set(
    pendingRequests.filter((request) => request.status === "PENDING" && request.action === "REMOVE")
      .map((request) => request.workerId)
  );

  async function submitRequest(body: Record<string, unknown>) {
    const response = await fetch("/api/manager/worker-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await response.json().catch(() => null)) as {
      error?: string;
    } | null;
    if (!response.ok) throw new Error(data?.error ?? "Kërkesa nuk u dërgua.");
  }

  async function handleAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      await submitRequest({ action: "ADD", name, email, password });
      setName("");
      setEmail("");
      setPassword("");
      setShowPassword(false);
      setFeedback("Kërkesa u ruajt në panel. Njoftimi me email dërgohet sapo shërbimi të jetë i disponueshëm.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Kërkesa nuk u dërgua.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove(workerId: number) {
    setBusyWorkerId(workerId);
    setError(null);
    setFeedback(null);
    try {
      await submitRequest({ action: "REMOVE", workerId });
      setFeedback("Kërkesa u ruajt në panel. Njoftimi me email dërgohet sapo shërbimi të jetë i disponueshëm.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Kërkesa nuk u dërgua.");
    } finally {
      setBusyWorkerId(null);
    }
  }

  return (
    <div className="min-h-screen bg-stone-bg">
      <PortalHeader userName={userName} userEmail={userEmail} role="MENAGJERI" />
      <main className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="border-b border-stone-line pb-6">
          <p className="text-xs font-semibold tracking-[0.14em] text-brick uppercase">
            Paneli i Menaxherit · Ekipi
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-manrope)] text-2xl font-bold text-charcoal">
            Punëtorët
          </h1>
          <p className="mt-1 text-sm text-concrete">
            Shikoni punëtorët aktivë. Shtimi ose largimi dërgohet te Superadmini për miratim.
          </p>
        </div>

        {feedback && <p role="status" className="mt-5 rounded-sm border border-charcoal bg-surface px-4 py-3 text-sm">{feedback}</p>}
        {error && <p role="alert" className="mt-5 rounded-sm border border-brick bg-brick/5 px-4 py-3 text-sm text-brick">{error}</p>}

        <section className="mt-6 rounded-sm border border-stone-line bg-surface p-5">
          <h2 className="font-[family-name:var(--font-manrope)] text-lg font-bold text-charcoal">Kërko shtimin e punëtorit</h2>
          <p className="mt-1 text-sm text-concrete">Llogaria dhe fjalëkalimi aktivizohen pasi Superadmini ta miratojë kërkesën.</p>
          <form onSubmit={handleAdd} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]">
            <label className="text-xs font-semibold text-charcoal">
              Emri i plotë
              <input required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5 block min-h-[42px] w-full rounded-sm border border-stone-line bg-white px-3 text-sm font-normal" />
            </label>
            <label className="text-xs font-semibold text-charcoal">
              Emaili
              <input required type="email" maxLength={160} value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1.5 block min-h-[42px] w-full rounded-sm border border-stone-line bg-white px-3 text-sm font-normal" />
            </label>
            <label className="text-xs font-semibold text-charcoal">
              Fjalëkalimi (minimum 10 karaktere)
              <span className="mt-1.5 flex min-h-[42px] w-full overflow-hidden rounded-sm border border-stone-line bg-white focus-within:border-charcoal">
                <input required type={showPassword ? "text" : "password"} minLength={10} maxLength={200} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="min-w-0 flex-1 bg-transparent px-3 text-sm font-normal outline-none" />
                <button type="button" aria-label={showPassword ? "Fshih fjalëkalimin" : "Shfaq fjalëkalimin"} aria-pressed={showPassword} onClick={() => setShowPassword((shown) => !shown)} className="inline-flex w-11 shrink-0 items-center justify-center text-concrete hover:text-charcoal">
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                </button>
              </span>
            </label>
            <button type="submit" disabled={busy} className="mt-auto inline-flex min-h-[42px] items-center justify-center gap-2 rounded-sm bg-brick px-4 text-xs font-semibold text-white disabled:opacity-60">
              <Plus className="h-4 w-4" aria-hidden="true" />
              {busy ? "Duke dërguar..." : "Dërgo kërkesën"}
            </button>
          </form>
        </section>

        <section className="mt-8">
          <h2 className="font-[family-name:var(--font-manrope)] text-lg font-bold text-charcoal">Punëtorët aktivë ({workers.length})</h2>
          {workers.length === 0 ? (
            <p className="mt-3 rounded-sm border border-stone-line bg-surface p-5 text-sm text-concrete">Nuk ka punëtorë aktivë.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {workers.map((worker) => {
                const removalPending = pendingRemovalIds.has(worker.id);
                return (
                  <li key={worker.id} className="flex flex-col justify-between gap-3 rounded-sm border border-stone-line bg-surface p-5 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-3">
                      <UserRound className="mt-1 h-5 w-5 text-brick" aria-hidden="true" />
                      <div>
                        <p className="font-semibold text-charcoal">{worker.name}</p>
                        <p className="text-xs text-concrete">{worker.email}</p>
                        {removalPending && <p className="mt-1 text-xs font-semibold text-brick">Kërkesa për largim në pritje të miratimit</p>}
                      </div>
                    </div>
                    <button type="button" onClick={() => handleRemove(worker.id)} disabled={removalPending || busyWorkerId === worker.id} className="inline-flex min-h-[38px] items-center justify-center gap-2 rounded-sm border border-brick px-3 text-xs font-semibold text-brick disabled:opacity-50">
                      <UserRoundX className="h-4 w-4" aria-hidden="true" />
                      {removalPending ? "Në pritje" : busyWorkerId === worker.id ? "Duke dërguar..." : "Kërko largimin"}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {pendingRequests.some((request) => request.status === "PENDING" && request.action === "ADD") && (
          <section className="mt-8 rounded-sm border border-stone-line bg-surface p-5">
            <h2 className="font-[family-name:var(--font-manrope)] text-base font-bold text-charcoal">Kërkesat për shtim në pritje</h2>
            <ul className="mt-3 space-y-2 text-sm text-concrete">
              {pendingRequests.filter((request) => request.status === "PENDING" && request.action === "ADD").map((request) => (
                <li key={request.id}>{request.requestedName} · {request.requestedEmail}</li>
              ))}
            </ul>
          </section>
        )}
        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          {(["APPROVED", "REJECTED"] as const).map((status) => (
            <RequestCategory key={status} title={status === "APPROVED" ? "Kërkesat e aprovuara" : "Kërkesat e refuzuara"}>
              {pendingRequests.filter((request) => request.status === status).map((request) => (
                <article key={request.id} className="rounded-sm border border-stone-line p-4">
                  <p className="text-xs font-semibold uppercase text-brick">Kërkesë për {request.action === "ADD" ? "shtim" : "largim"}</p>
                  <h3 className="mt-1 font-semibold text-charcoal">{request.action === "ADD" ? request.requestedName ?? "Punëtor" : `Punëtor #${request.workerId}`}</h3>
                  {request.action === "ADD" && <p className="text-sm text-concrete">{request.requestedEmail}</p>}
                </article>
              ))}
            </RequestCategory>
          ))}
        </div>
      </main>
    </div>
  );
}
