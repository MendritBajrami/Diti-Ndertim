"use client";

import { useState, type FormEvent } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { PortalHeader } from "@/components/PortalHeader";
import type { ServiceRecord } from "@/db/schema";

interface AdminServicesClientProps {
  userName: string;
  userEmail: string;
  initialServices: ServiceRecord[];
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/ë/g, "e")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

export function AdminServicesClient({
  userName,
  userEmail,
  initialServices,
}: AdminServicesClientProps) {
  const [list, setList] = useState<ServiceRecord[]>(initialServices);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ServiceRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const [code, setCode] = useState("");
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [fullDescription, setFullDescription] = useState("");
  const [scopeText, setScopeText] = useState("");
  const [suitableFor, setSuitableFor] = useState("");
  const [sortOrder, setSortOrder] = useState("1");
  const [active, setActive] = useState(true);

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function openNew() {
    setEditing(null);
    const nextNum = String(list.length + 1).padStart(2, "0");
    setCode(nextNum);
    setSlug("");
    setTitle("");
    setShortDescription("");
    setFullDescription("");
    setScopeText("");
    setSuitableFor("");
    setSortOrder(String(list.length + 1));
    setActive(true);
    setError(null);
    setShowForm(true);
  }

  function openEdit(item: ServiceRecord) {
    setEditing(item);
    setCode(item.code);
    setSlug(item.slug);
    setTitle(item.title);
    setShortDescription(item.shortDescription);
    setFullDescription(item.fullDescription);
    setScopeText((item.scope ?? []).join("\n"));
    setSuitableFor(item.suitableFor);
    setSortOrder(String(item.sortOrder));
    setActive(item.active);
    setError(null);
    setShowForm(true);
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    setError(null);

    const scope = scopeText
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    const payload = {
      code,
      slug,
      title,
      shortDescription,
      fullDescription,
      scope,
      suitableFor,
      sortOrder: Number(sortOrder) || 0,
      active,
    };

    try {
      const url = editing
        ? `/api/admin/services/${editing.id}`
        : "/api/admin/services";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        service?: ServiceRecord;
        error?: string;
      } | null;

      if (!res.ok || !data?.service) {
        setError(data?.error ?? "Nuk u ruajt shërbimi.");
        return;
      }

      if (editing) {
        setList((prev) =>
          prev.map((s) => (s.id === data.service!.id ? data.service! : s))
        );
        setFeedback("Shërbimi u përditësua.");
      } else {
        setList((prev) => [...prev, data.service!]);
        setFeedback("Shërbimi i ri u shtua.");
      }

      setShowForm(false);
      setEditing(null);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: number) {
    setFeedback(null);
    setError(null);
    const res = await fetch(`/api/admin/services/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      setError("Nuk u fshi shërbimi.");
      return;
    }
    setList((prev) => prev.filter((s) => s.id !== id));
    setConfirmDeleteId(null);
    setFeedback("Shërbimi u fshi.");
  }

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
              Superadmin · Katalogu
            </p>
            <h1 className="mt-2 font-[family-name:var(--font-manrope)] text-2xl font-bold text-charcoal">
              Shërbimet e kompanisë
            </h1>
            <p className="mt-1 text-sm text-concrete">
              Ndryshoni shërbimet ekzistuese ose shtoni shërbime të reja për
              faqen publike.
            </p>
          </div>

          <button
            type="button"
            onClick={openNew}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-sm bg-brick px-4 text-xs font-semibold text-white hover:bg-brick-hover"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Shto shërbim të ri</span>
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

        {showForm && (
          <form
            onSubmit={handleSave}
            className="mt-6 rounded-sm border border-stone-line bg-surface p-6"
          >
            <h2 className="font-[family-name:var(--font-manrope)] text-lg font-bold text-charcoal">
              {editing ? `Ndrysho: ${editing.title}` : "Shto shërbim të ri"}
            </h2>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="srv-title"
                  className="block text-xs font-semibold text-charcoal uppercase"
                >
                  Titulli *
                </label>
                <input
                  id="srv-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (!editing) setSlug(slugify(e.target.value));
                  }}
                  className="mt-1.5 block min-h-[42px] w-full rounded-sm border border-stone-line bg-white px-3 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="srv-slug"
                  className="block text-xs font-semibold text-charcoal uppercase"
                >
                  Slug (URL) *
                </label>
                <input
                  id="srv-slug"
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="mt-1.5 block min-h-[42px] w-full rounded-sm border border-stone-line bg-white px-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="srv-code"
                    className="block text-xs font-semibold text-charcoal uppercase"
                  >
                    Kodi *
                  </label>
                  <input
                    id="srv-code"
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="mt-1.5 block min-h-[42px] w-full rounded-sm border border-stone-line bg-white px-3 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="srv-order"
                    className="block text-xs font-semibold text-charcoal uppercase"
                  >
                    Renditja
                  </label>
                  <input
                    id="srv-order"
                    type="number"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    className="mt-1.5 block min-h-[42px] w-full rounded-sm border border-stone-line bg-white px-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="srv-suitable"
                  className="block text-xs font-semibold text-charcoal uppercase"
                >
                  E përshtatshme për *
                </label>
                <input
                  id="srv-suitable"
                  type="text"
                  required
                  value={suitableFor}
                  onChange={(e) => setSuitableFor(e.target.value)}
                  className="mt-1.5 block min-h-[42px] w-full rounded-sm border border-stone-line bg-white px-3 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="srv-short"
                  className="block text-xs font-semibold text-charcoal uppercase"
                >
                  Përshkrimi i shkurtër (për ballinën) *
                </label>
                <textarea
                  id="srv-short"
                  rows={2}
                  required
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  className="mt-1.5 block w-full rounded-sm border border-stone-line bg-white p-3 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="srv-full"
                  className="block text-xs font-semibold text-charcoal uppercase"
                >
                  Përshkrimi i plotë (për faqen e shërbimeve) *
                </label>
                <textarea
                  id="srv-full"
                  rows={3}
                  required
                  value={fullDescription}
                  onChange={(e) => setFullDescription(e.target.value)}
                  className="mt-1.5 block w-full rounded-sm border border-stone-line bg-white p-3 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="srv-scope"
                  className="block text-xs font-semibold text-charcoal uppercase"
                >
                  Çfarë përfshin puna (një pikë për rresht) *
                </label>
                <textarea
                  id="srv-scope"
                  rows={4}
                  required
                  value={scopeText}
                  onChange={(e) => setScopeText(e.target.value)}
                  placeholder="Shkruani çdo pikë në një rresht të ri..."
                  className="mt-1.5 block w-full rounded-sm border border-stone-line bg-white p-3 text-sm"
                />
              </div>
            </div>

            <label className="mt-4 flex items-center gap-2 text-sm font-medium text-charcoal">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
              />
              <span>Aktiv në faqen publike</span>
            </label>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-[42px] items-center justify-center rounded-sm bg-brick px-5 text-sm font-semibold text-white hover:bg-brick-hover disabled:opacity-65"
              >
                {busy ? "Duke ruajtur..." : "Ruaj shërbimin"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditing(null);
                }}
                className="inline-flex min-h-[42px] items-center justify-center rounded-sm border border-stone-line px-4 text-sm font-semibold text-charcoal"
              >
                Anulo
              </button>
            </div>
          </form>
        )}

        <div className="mt-6 space-y-3">
          {list.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between gap-4 rounded-sm border border-stone-line bg-surface p-5 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase">
                  <span className="text-brick">SHËRBIMI {item.code}</span>
                  <span
                    className={`rounded-sm px-2 py-0.5 ${
                      item.active
                        ? "bg-charcoal text-white"
                        : "bg-stone-bg text-concrete"
                    }`}
                  >
                    {item.active ? "Aktiv" : "Joaktiv"}
                  </span>
                </div>
                <h2 className="mt-1 font-[family-name:var(--font-manrope)] text-base font-bold text-charcoal">
                  {item.title}
                </h2>
                <p className="mt-1 text-xs text-concrete">
                  {item.shortDescription}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-sm border border-stone-line px-3 text-xs font-semibold text-charcoal hover:border-charcoal"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Ndrysho</span>
                </button>

                {confirmDeleteId === item.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="min-h-[36px] rounded-sm bg-brick px-3 text-xs font-semibold text-white"
                    >
                      Konfirmo
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="min-h-[36px] rounded-sm border border-stone-line px-2.5 text-xs font-semibold"
                    >
                      Anulo
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(item.id)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-sm border border-stone-line px-3 text-xs font-semibold text-brick hover:border-brick"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Fshij</span>
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
