"use client";

import { useState, type FormEvent } from "react";
import { UserPlus } from "lucide-react";
import { PortalHeader } from "@/components/PortalHeader";
import type { UserRole } from "@/db/schema";

export interface PublicUserRow {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  createdAt: Date | string;
}

interface AdminUsersClientProps {
  currentUserId: number;
  userName: string;
  userEmail: string;
  initialUsers: PublicUserRow[];
}

const ROLE_LABELS: Record<UserRole, string> = {
  SUPERADMIN: "Superadmin",
  MENAGJERI: "Menaxher",
  PUNETORET: "Punëtor",
};

export function AdminUsersClient({
  currentUserId,
  userName,
  userEmail,
  initialUsers,
}: AdminUsersClientProps) {
  const [usersList, setUsersList] = useState<PublicUserRow[]>(initialUsers);
  const [showCreate, setShowCreate] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("PUNETORET");

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    setError(null);

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role, active: true }),
      });

      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        user?: PublicUserRow;
        error?: string;
      } | null;

      if (!res.ok || !data?.user) {
        setError(data?.error ?? "Nuk u krijua llogaria.");
        return;
      }

      setUsersList((prev) => [data.user!, ...prev]);
      setName("");
      setEmail("");
      setPassword("");
      setRole("PUNETORET");
      setShowCreate(false);
      setFeedback("Llogaria u krijua me sukses.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRoleChange(userId: number, nextRole: UserRole) {
    setFeedback(null);
    setError(null);
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: nextRole }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      user?: PublicUserRow;
      error?: string;
    } | null;

    if (!res.ok || !data?.user) {
      setError(data?.error ?? "Nuk u ndryshua roli.");
      return;
    }

    setUsersList((prev) =>
      prev.map((u) => (u.id === userId ? data.user! : u))
    );
    setFeedback(
      "Roli u përditësua dhe sesionet ekzistuese të përdoruesit u mbyllën."
    );
  }

  async function handleToggleActive(user: PublicUserRow) {
    setFeedback(null);
    setError(null);
    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !user.active }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      user?: PublicUserRow;
      error?: string;
    } | null;

    if (!res.ok || !data?.user) {
      setError(data?.error ?? "Nuk u ndryshua gjendja e llogarisë.");
      return;
    }

    setUsersList((prev) =>
      prev.map((u) => (u.id === user.id ? data.user! : u))
    );
    setFeedback(
      data.user.active
        ? "Llogaria u aktivizua."
        : "Llogaria u çaktivizua dhe sesionet e saj u mbyllën."
    );
  }

  function renderUserCard(u: PublicUserRow) {
    const isSelf = u.id === currentUserId;
    return (
      <article
        key={u.id}
        className="flex flex-col justify-between gap-4 rounded-sm border border-stone-line bg-surface p-5 sm:flex-row sm:items-center"
      >
        <div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase">
            <span className="rounded-sm bg-charcoal px-2 py-0.5 text-white">
              {ROLE_LABELS[u.role]}
            </span>
            <span className={`rounded-sm px-2 py-0.5 ${u.active ? "bg-stone-bg text-charcoal" : "bg-brick/10 text-brick"}`}>
              {u.active ? "Aktiv" : "I çaktivizuar"}
            </span>
            {isSelf && <span className="text-concrete">(Llogaria juaj)</span>}
          </div>
          <h2 className="mt-1.5 font-[family-name:var(--font-manrope)] text-base font-bold text-charcoal">
            {u.name}
          </h2>
          <p className="text-xs text-concrete">{u.email}</p>
        </div>

        {!isSelf && (
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label={`Roli për ${u.name}`}
              value={u.role}
              onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
              className="min-h-[38px] rounded-sm border border-stone-line bg-white px-3 text-xs font-semibold text-charcoal"
            >
              <option value="PUNETORET">Punëtor</option>
              <option value="MENAGJERI">Menaxher</option>
              <option value="SUPERADMIN">Superadmin</option>
            </select>
            <button
              type="button"
              onClick={() => handleToggleActive(u)}
              className={`min-h-[38px] rounded-sm border px-3 text-xs font-semibold ${u.active ? "border-brick text-brick hover:bg-brick/5" : "border-charcoal text-charcoal hover:bg-stone-bg"}`}
            >
              {u.active ? "Çaktivizo" : "Riaktivizo"}
            </button>
          </div>
        )}
      </article>
    );
  }

  const workerUsers = usersList.filter((user) => user.role === "PUNETORET");
  const otherUsers = usersList.filter((user) => user.role !== "PUNETORET");

  return (
    <div className="min-h-screen bg-stone-bg">
      <PortalHeader
        userName={userName}
        userEmail={userEmail}
        role="SUPERADMIN"
      />

      <main className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-line pb-6">
          <div>
            <p className="text-xs font-semibold tracking-[0.14em] text-brick uppercase">
              Superadmin · Qasja dhe Rolet
            </p>
            <h1 className="mt-2 font-[family-name:var(--font-manrope)] text-2xl font-bold text-charcoal">
              Përdoruesit dhe rolet
            </h1>
            <p className="mt-1 text-sm text-concrete">
              Krijoni dhe menaxhoni llogaritë e menaxherëve dhe punëtorëve.
              Çaktivizimi ruan historinë e raporteve.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowCreate((prev) => !prev)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-sm bg-brick px-4 text-xs font-semibold text-white hover:bg-brick-hover"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>Krijo llogari të re</span>
          </button>
        </div>

        {feedback && (
          <div
            role="status"
            className="mt-6 rounded-sm border border-charcoal bg-surface px-4 py-3 text-sm font-medium text-charcoal"
          >
            {feedback}
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="mt-6 rounded-sm border border-brick bg-brick/5 px-4 py-3 text-sm font-medium text-brick"
          >
            {error}
          </div>
        )}

        {showCreate && (
          <form
            onSubmit={handleCreate}
            className="mt-6 rounded-sm border border-stone-line bg-surface p-6"
          >
            <h2 className="font-[family-name:var(--font-manrope)] text-lg font-bold text-charcoal">
              Krijo llogari të re
            </h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="u-name"
                  className="block text-xs font-semibold text-charcoal uppercase"
                >
                  Emri i plotë *
                </label>
                <input
                  id="u-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 block min-h-[42px] w-full rounded-sm border border-stone-line bg-white px-3 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="u-email"
                  className="block text-xs font-semibold text-charcoal uppercase"
                >
                  Emaili *
                </label>
                <input
                  id="u-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 block min-h-[42px] w-full rounded-sm border border-stone-line bg-white px-3 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="u-password"
                  className="block text-xs font-semibold text-charcoal uppercase"
                >
                  Fjalëkalimi (min. 10 karaktere) *
                </label>
                <input
                  id="u-password"
                  type="password"
                  required
                  minLength={10}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1.5 block min-h-[42px] w-full rounded-sm border border-stone-line bg-white px-3 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="u-role"
                  className="block text-xs font-semibold text-charcoal uppercase"
                >
                  Roli *
                </label>
                <select
                  id="u-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="mt-1.5 block min-h-[42px] w-full rounded-sm border border-stone-line bg-white px-3 text-sm"
                >
                  <option value="PUNETORET">Punëtor</option>
                  <option value="MENAGJERI">Menaxher</option>
                  <option value="SUPERADMIN">Superadmin</option>
                </select>
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-[42px] items-center justify-center rounded-sm bg-brick px-5 text-sm font-semibold text-white hover:bg-brick-hover disabled:opacity-65"
              >
                {busy ? "Duke krijuar..." : "Ruaj llogarinë"}
              </button>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="inline-flex min-h-[42px] items-center justify-center rounded-sm border border-stone-line px-4 text-sm font-semibold text-charcoal"
              >
                Anulo
              </button>
            </div>
          </form>
        )}

        <div className="mt-6 space-y-3">
          {otherUsers.map(renderUserCard)}
          {workerUsers.length > 1 ? (
            <details className="rounded-sm border border-stone-line bg-surface">
              <summary className="flex min-h-[68px] cursor-pointer list-none items-center justify-between p-5 [&::-webkit-details-marker]:hidden">
                <span>
                  <span className="block text-xs font-semibold tracking-[0.12em] text-concrete uppercase">Punëtorët</span>
                  <span className="mt-1 block text-sm text-charcoal">{workerUsers.length} llogari punëtorësh</span>
                </span>
                <span aria-hidden="true" className="text-sm font-semibold text-brick">Shfaq / Fshih</span>
              </summary>
              <div className="space-y-3 border-t border-stone-line p-3">
                {workerUsers.map(renderUserCard)}
              </div>
            </details>
          ) : (
            workerUsers.map(renderUserCard)
          )}
        </div>
      </main>
    </div>
  );
}
