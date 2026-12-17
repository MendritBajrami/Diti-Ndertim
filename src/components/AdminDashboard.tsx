"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  LogOut,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Pencil,
  ExternalLink,
} from "lucide-react";
import { SERVICES, getServiceTitle } from "@/config/site";
import type {
  Project,
  ProjectImage,
  QuoteRequest,
  QuoteStatus,
} from "@/db/schema";

interface AdminDashboardProps {
  adminEmail: string;
  initialQuotes: QuoteRequest[];
  initialProjects: Project[];
  databaseConfigured: boolean;
}

const STATUS_LABELS: Record<QuoteStatus, string> = {
  NEW: "E re",
  CONTACTED: "E kontaktuar",
  QUOTED: "Me ofertë",
  COMPLETED: "E përfunduar",
};

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/ë/g, "e")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140);
}

export function AdminDashboard({
  adminEmail,
  initialQuotes,
  initialProjects,
  databaseConfigured,
}: AdminDashboardProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"quotes" | "projects">("quotes");

  const [quotes, setQuotes] = useState<QuoteRequest[]>(initialQuotes);
  const [statusFilter, setStatusFilter] = useState<QuoteStatus | "ALL">("ALL");
  const [selectedQuoteId, setSelectedQuoteId] = useState<number | null>(null);
  const [confirmDeleteQuoteId, setConfirmDeleteQuoteId] = useState<
    number | null
  >(null);

  const [projectsList, setProjectsList] = useState<Project[]>(initialProjects);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [confirmDeleteProjectId, setConfirmDeleteProjectId] = useState<
    number | null
  >(null);

  // Fushat e formularit të projektit
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState(SERVICES[0]?.slug ?? "");
  const [location, setLocation] = useState("");
  const [completionYear, setCompletionYear] = useState(
    String(new Date().getFullYear())
  );
  const [description, setDescription] = useState("");
  const [published, setPublished] = useState(false);
  const [images, setImages] = useState<ProjectImage[]>([]);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const newQuotesCount = quotes.filter((q) => q.status === "NEW").length;
  const publishedProjectsCount = projectsList.filter((p) => p.published).length;

  const filteredQuotes =
    statusFilter === "ALL"
      ? quotes
      : quotes.filter((q) => q.status === statusFilter);

  const selectedQuote =
    quotes.find((q) => q.id === selectedQuoteId) ?? null;

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  async function handleQuoteStatusChange(id: number, status: QuoteStatus) {
    setErrorMsg(null);
    setFeedback(null);
    const res = await fetch(`/api/admin/quotes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      quote?: QuoteRequest;
      error?: string;
    } | null;

    if (!res.ok || !data?.quote) {
      setErrorMsg(data?.error ?? "Nuk u përditësua statusi.");
      return;
    }

    setQuotes((prev) => prev.map((q) => (q.id === id ? data.quote! : q)));
    setFeedback("Statusi i kërkesës u përditësua.");
  }

  async function handleDeleteQuote(id: number) {
    setErrorMsg(null);
    setFeedback(null);
    const res = await fetch(`/api/admin/quotes/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      setErrorMsg("Nuk u arrit fshirja e kërkesës.");
      return;
    }
    setQuotes((prev) => prev.filter((q) => q.id !== id));
    if (selectedQuoteId === id) setSelectedQuoteId(null);
    setConfirmDeleteQuoteId(null);
    setFeedback("Kërkesa u fshi.");
  }

  function openNewProjectForm() {
    setEditingProject(null);
    setTitle("");
    setSlug("");
    setCategory(SERVICES[0]?.slug ?? "");
    setLocation("");
    setCompletionYear(String(new Date().getFullYear()));
    setDescription("");
    setPublished(false);
    setImages([]);
    setErrorMsg(null);
    setShowProjectForm(true);
  }

  function openEditProjectForm(project: Project) {
    setEditingProject(project);
    setTitle(project.title);
    setSlug(project.slug);
    setCategory(project.category);
    setLocation(project.location ?? "");
    setCompletionYear(String(project.completionYear));
    setDescription(project.description);
    setPublished(project.published);
    setImages(project.images ?? []);
    setErrorMsg(null);
    setShowProjectForm(true);
  }

  function addImageRow() {
    setImages((prev) => [
      ...prev,
      { url: "", alt: "", isIllustration: false },
    ]);
  }

  function updateImageRow(
    idx: number,
    patch: Partial<ProjectImage>
  ) {
    setImages((prev) =>
      prev.map((img, i) => (i === idx ? { ...img, ...patch } : img))
    );
  }

  function removeImageRow(idx: number) {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSaveProject(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setErrorMsg(null);
    setFeedback(null);
    setBusy(true);

    const payload = {
      title,
      slug,
      category,
      location,
      description,
      completionYear: Number(completionYear),
      images: images.filter((img) => img.url.trim().length > 0),
      published,
    };

    try {
      const url = editingProject
        ? `/api/admin/projects/${editingProject.id}`
        : "/api/admin/projects";
      const method = editingProject ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        project?: Project;
        error?: string;
      } | null;

      if (!res.ok || !data?.project) {
        setErrorMsg(data?.error ?? "Nuk u ruajt projekti.");
        return;
      }

      if (editingProject) {
        setProjectsList((prev) =>
          prev.map((p) => (p.id === data.project!.id ? data.project! : p))
        );
        setFeedback("Projekti u përditësua.");
      } else {
        setProjectsList((prev) => [data.project!, ...prev]);
        setFeedback("Projekti i ri u shtua.");
      }

      setShowProjectForm(false);
      setEditingProject(null);
    } finally {
      setBusy(false);
    }
  }

  async function handleTogglePublish(project: Project) {
    setErrorMsg(null);
    setFeedback(null);
    const res = await fetch(`/api/admin/projects/${project.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: !project.published }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      project?: Project;
      error?: string;
    } | null;

    if (!res.ok || !data?.project) {
      setErrorMsg(data?.error ?? "Nuk u ndryshua statusi i publikimit.");
      return;
    }

    setProjectsList((prev) =>
      prev.map((p) => (p.id === project.id ? data.project! : p))
    );
    setFeedback(
      data.project.published
        ? "Projekti u publikua në faqen publike."
        : "Projekti u hoq nga faqja publike."
    );
  }

  async function handleDeleteProject(id: number) {
    setErrorMsg(null);
    setFeedback(null);
    const res = await fetch(`/api/admin/projects/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      setErrorMsg("Nuk u fshi projekti.");
      return;
    }
    setProjectsList((prev) => prev.filter((p) => p.id !== id));
    setConfirmDeleteProjectId(null);
    setFeedback("Projekti u fshi.");
  }

  return (
    <div className="min-h-screen bg-stone-bg">
      <header className="border-b border-stone-line bg-surface">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.14em] text-brick uppercase">
              Paneli Privat · Diti Ndërtim
            </p>
            <h1 className="font-[family-name:var(--font-manrope)] text-xl font-bold text-charcoal">
              Menaxhimi i kërkesave dhe projekteve
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-concrete">{adminEmail}</span>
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
      </header>

      <main className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:px-8">
        {!databaseConfigured && (
          <div
            role="alert"
            className="mb-6 rounded-sm border border-brick bg-surface p-4 text-sm text-charcoal"
          >
            <strong>Vërejtje:</strong> <code>DATABASE_URL</code> nuk është
            konfiguruar. Lidhni Neon PostgreSQL për të ruajtur dhe lexuar
            kërkesat dhe projektet.
          </div>
        )}

        {/* Statistikat */}
        <section
          aria-label="Përmbledhja"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div className="rounded-sm border border-stone-line bg-surface p-5">
            <p className="text-xs font-semibold tracking-[0.12em] text-concrete uppercase">
              Kërkesa të reja (NEW)
            </p>
            <p className="mt-2 font-[family-name:var(--font-manrope)] text-3xl font-bold text-brick">
              {newQuotesCount}
            </p>
          </div>
          <div className="rounded-sm border border-stone-line bg-surface p-5">
            <p className="text-xs font-semibold tracking-[0.12em] text-concrete uppercase">
              Gjithsej kërkesa
            </p>
            <p className="mt-2 font-[family-name:var(--font-manrope)] text-3xl font-bold text-charcoal">
              {quotes.length}
            </p>
          </div>
          <div className="rounded-sm border border-stone-line bg-surface p-5">
            <p className="text-xs font-semibold tracking-[0.12em] text-concrete uppercase">
              Projekte të publikuara
            </p>
            <p className="mt-2 font-[family-name:var(--font-manrope)] text-3xl font-bold text-charcoal">
              {publishedProjectsCount}
            </p>
          </div>
          <div className="rounded-sm border border-stone-line bg-surface p-5">
            <p className="text-xs font-semibold tracking-[0.12em] text-concrete uppercase">
              Gjithsej projekte
            </p>
            <p className="mt-2 font-[family-name:var(--font-manrope)] text-3xl font-bold text-charcoal">
              {projectsList.length}
            </p>
          </div>
        </section>

        {feedback && (
          <div
            role="status"
            className="mt-6 rounded-sm border border-charcoal bg-surface px-4 py-3 text-sm font-medium text-charcoal"
          >
            {feedback}
          </div>
        )}
        {errorMsg && (
          <div
            role="alert"
            className="mt-6 rounded-sm border border-brick bg-brick/5 px-4 py-3 text-sm font-medium text-brick"
          >
            {errorMsg}
          </div>
        )}

        {/* Tabs */}
        <div className="mt-8 flex gap-2 border-b border-stone-line">
          <button
            type="button"
            onClick={() => setActiveTab("quotes")}
            className={`min-h-[44px] border-b-2 px-4 text-sm font-semibold transition-colors ${
              activeTab === "quotes"
                ? "border-brick text-brick"
                : "border-transparent text-concrete hover:text-charcoal"
            }`}
          >
            Kërkesat për ofertë ({quotes.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("projects")}
            className={`min-h-[44px] border-b-2 px-4 text-sm font-semibold transition-colors ${
              activeTab === "projects"
                ? "border-brick text-brick"
                : "border-transparent text-concrete hover:text-charcoal"
            }`}
          >
            Projektet ({projectsList.length})
          </button>
        </div>

        {/* Tab 1: Kërkesat për ofertë */}
        {activeTab === "quotes" && (
          <section className="mt-6">
            <div className="flex flex-wrap items-center gap-2">
              {(["ALL", "NEW", "CONTACTED", "QUOTED", "COMPLETED"] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`min-h-[38px] rounded-sm border px-3 py-1.5 text-xs font-semibold uppercase ${
                      statusFilter === st
                        ? "border-charcoal bg-charcoal text-white"
                        : "border-stone-line bg-surface text-charcoal hover:border-charcoal"
                    }`}
                  >
                    {st === "ALL" ? "Të gjitha" : `${st} (${STATUS_LABELS[st]})`}
                  </button>
                )
              )}
            </div>

            {filteredQuotes.length === 0 ? (
              <div className="mt-6 rounded-sm border border-stone-line bg-surface p-8 text-center text-sm text-concrete">
                Nuk ka kërkesa në këtë filtër.
              </div>
            ) : (
              <div className="mt-6 grid gap-6 lg:grid-cols-12">
                <div className="space-y-3 lg:col-span-7">
                  {filteredQuotes.map((quote) => (
                    <article
                      key={quote.id}
                      className={`rounded-sm border bg-surface p-4 transition-colors ${
                        selectedQuoteId === quote.id
                          ? "border-brick"
                          : "border-stone-line"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded-sm bg-stone-bg px-2 py-0.5 text-[11px] font-semibold text-charcoal uppercase">
                              {quote.status}
                            </span>
                            <span className="text-xs text-concrete">
                              {new Date(quote.createdAt).toLocaleDateString(
                                "sq-AL"
                              )}
                            </span>
                          </div>
                          <h2 className="mt-2 font-[family-name:var(--font-manrope)] text-base font-bold text-charcoal">
                            {quote.name}
                          </h2>
                          <p className="text-xs text-concrete">
                            {getServiceTitle(quote.serviceType)} · {quote.location}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedQuoteId(quote.id)}
                            className="min-h-[36px] rounded-sm border border-stone-line px-3 text-xs font-semibold text-charcoal hover:border-charcoal"
                          >
                            Detajet
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>

                <div className="lg:col-span-5">
                  {selectedQuote ? (
                    <div className="rounded-sm border border-stone-line bg-surface p-6">
                      <p className="text-xs font-semibold tracking-[0.12em] text-brick uppercase">
                        Detajet e kërkesës #{selectedQuote.id}
                      </p>
                      <h3 className="mt-2 font-[family-name:var(--font-manrope)] text-xl font-bold text-charcoal">
                        {selectedQuote.name}
                      </h3>

                      <dl className="mt-4 space-y-3 text-sm">
                        <div>
                          <dt className="text-xs text-concrete">Telefoni</dt>
                          <dd className="font-semibold text-charcoal">
                            {selectedQuote.phone}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-concrete">Lokacioni</dt>
                          <dd className="font-medium text-charcoal">
                            {selectedQuote.location}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-concrete">Shërbimi</dt>
                          <dd className="font-medium text-charcoal">
                            {getServiceTitle(selectedQuote.serviceType)}
                          </dd>
                        </div>
                        {selectedQuote.areaSqm && (
                          <div>
                            <dt className="text-xs text-concrete">Sipërfaqja</dt>
                            <dd className="font-medium text-charcoal">
                              {selectedQuote.areaSqm}
                            </dd>
                          </div>
                        )}
                        <div>
                          <dt className="text-xs text-concrete">Përshkrimi</dt>
                          <dd className="mt-1 whitespace-pre-line text-charcoal">
                            {selectedQuote.description}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-6 border-t border-stone-line pt-4">
                        <label
                          htmlFor="quote-status-select"
                          className="block text-xs font-semibold text-charcoal uppercase"
                        >
                          Ndrysho statusin
                        </label>
                        <select
                          id="quote-status-select"
                          value={selectedQuote.status}
                          onChange={(e) =>
                            handleQuoteStatusChange(
                              selectedQuote.id,
                              e.target.value as QuoteStatus
                            )
                          }
                          className="mt-2 block min-h-[42px] w-full rounded-sm border border-stone-line bg-white px-3 text-sm text-charcoal"
                        >
                          {(
                            ["NEW", "CONTACTED", "QUOTED", "COMPLETED"] as const
                          ).map((st) => (
                            <option key={st} value={st}>
                              {st} — {STATUS_LABELS[st]}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="mt-5 border-t border-stone-line pt-4">
                        {confirmDeleteQuoteId === selectedQuote.id ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-medium text-brick">
                              Konfirmo fshirjen?
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteQuote(selectedQuote.id)}
                              className="min-h-[36px] rounded-sm bg-brick px-3 text-xs font-semibold text-white"
                            >
                              Po, fshije
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteQuoteId(null)}
                              className="min-h-[36px] rounded-sm border border-stone-line px-3 text-xs font-semibold text-charcoal"
                            >
                              Anulo
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDeleteQuoteId(selectedQuote.id)
                            }
                            className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-brick hover:text-brick-hover"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Fshij kërkesën</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-sm border border-stone-line bg-surface p-6 text-sm text-concrete">
                      Zgjidhni një kërkesë nga lista për të parë detajet dhe
                      për të ndryshuar statusin.
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Tab 2: Projektet */}
        {activeTab === "projects" && (
          <section className="mt-6">
            <div className="flex items-center justify-between">
              <h2 className="font-[family-name:var(--font-manrope)] text-lg font-bold text-charcoal">
                Lista e projekteve
              </h2>
              <button
                type="button"
                onClick={openNewProjectForm}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-sm bg-brick px-4 py-2 text-xs font-semibold text-white hover:bg-brick-hover"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Shto projekt të ri</span>
              </button>
            </div>

            {showProjectForm && (
              <form
                onSubmit={handleSaveProject}
                className="mt-6 rounded-sm border border-stone-line bg-surface p-6"
              >
                <h3 className="font-[family-name:var(--font-manrope)] text-lg font-bold text-charcoal">
                  {editingProject
                    ? `Ndrysho projektin: ${editingProject.title}`
                    : "Shto projekt të ri"}
                </h3>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="proj-title"
                      className="block text-xs font-semibold text-charcoal uppercase"
                    >
                      Titulli *
                    </label>
                    <input
                      id="proj-title"
                      type="text"
                      required
                      maxLength={160}
                      value={title}
                      onChange={(e) => {
                        setTitle(e.target.value);
                        if (!editingProject) {
                          setSlug(slugify(e.target.value));
                        }
                      }}
                      className="mt-1.5 block min-h-[42px] w-full rounded-sm border border-stone-line bg-white px-3 text-sm"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="proj-slug"
                      className="block text-xs font-semibold text-charcoal uppercase"
                    >
                      Slug (URL) *
                    </label>
                    <input
                      id="proj-slug"
                      type="text"
                      required
                      maxLength={160}
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      className="mt-1.5 block min-h-[42px] w-full rounded-sm border border-stone-line bg-white px-3 text-sm"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="proj-category"
                      className="block text-xs font-semibold text-charcoal uppercase"
                    >
                      Kategoria *
                    </label>
                    <select
                      id="proj-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="mt-1.5 block min-h-[42px] w-full rounded-sm border border-stone-line bg-white px-3 text-sm"
                    >
                      {SERVICES.map((s) => (
                        <option key={s.slug} value={s.slug}>
                          {s.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="proj-year"
                        className="block text-xs font-semibold text-charcoal uppercase"
                      >
                        Viti *
                      </label>
                      <input
                        id="proj-year"
                        type="number"
                        required
                        min={1990}
                        max={new Date().getFullYear() + 1}
                        value={completionYear}
                        onChange={(e) => setCompletionYear(e.target.value)}
                        className="mt-1.5 block min-h-[42px] w-full rounded-sm border border-stone-line bg-white px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="proj-location"
                        className="block text-xs font-semibold text-charcoal uppercase"
                      >
                        Lokacioni (ops.)
                      </label>
                      <input
                        id="proj-location"
                        type="text"
                        maxLength={140}
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        className="mt-1.5 block min-h-[42px] w-full rounded-sm border border-stone-line bg-white px-3 text-sm"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="proj-description"
                      className="block text-xs font-semibold text-charcoal uppercase"
                    >
                      Përshkrimi *
                    </label>
                    <textarea
                      id="proj-description"
                      rows={4}
                      required
                      maxLength={3000}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="mt-1.5 block w-full rounded-sm border border-stone-line bg-white p-3 text-sm"
                    />
                  </div>
                </div>

                {/* Fotografitë me URL të hostuara (pa ruajtje binare në PostgreSQL) */}
                <div className="mt-6 border-t border-stone-line pt-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-charcoal uppercase">
                      Fotografitë e projektit (URL HTTPS ose /images/...)
                    </p>
                    <button
                      type="button"
                      onClick={addImageRow}
                      className="text-xs font-semibold text-brick hover:text-brick-hover"
                    >
                      + Shto fotografi
                    </button>
                  </div>

                  {images.length > 0 && (
                    <div className="mt-3 space-y-3">
                      {images.map((img, idx) => (
                        <div
                          key={idx}
                          className="grid gap-2 rounded-sm border border-stone-line bg-stone-bg/50 p-3 sm:grid-cols-12"
                        >
                          <input
                            type="text"
                            placeholder="https://... ose /images/projekti.jpg"
                            value={img.url}
                            onChange={(e) =>
                              updateImageRow(idx, { url: e.target.value })
                            }
                            className="min-h-[38px] rounded-sm border border-stone-line bg-white px-2.5 text-xs sm:col-span-5"
                          />
                          <input
                            type="text"
                            placeholder="Teksti alternativ (alt)"
                            value={img.alt}
                            onChange={(e) =>
                              updateImageRow(idx, { alt: e.target.value })
                            }
                            className="min-h-[38px] rounded-sm border border-stone-line bg-white px-2.5 text-xs sm:col-span-4"
                          />
                          <label className="flex items-center gap-1.5 text-xs text-charcoal sm:col-span-2">
                            <input
                              type="checkbox"
                              checked={Boolean(img.isIllustration)}
                              onChange={(e) =>
                                updateImageRow(idx, {
                                  isIllustration: e.target.checked,
                                })
                              }
                            />
                            <span>Ilustrim</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => removeImageRow(idx)}
                            className="text-xs font-semibold text-brick sm:col-span-1"
                          >
                            Hiq
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <label className="mt-5 flex items-center gap-2 text-sm font-medium text-charcoal">
                  <input
                    type="checkbox"
                    checked={published}
                    onChange={(e) => setPublished(e.target.checked)}
                  />
                  <span>Publiko menjëherë në faqen publike</span>
                </label>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex min-h-[42px] items-center justify-center rounded-sm bg-brick px-5 text-sm font-semibold text-white hover:bg-brick-hover disabled:opacity-65"
                  >
                    {busy ? "Duke ruajtur..." : "Ruaj projektin"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowProjectForm(false);
                      setEditingProject(null);
                    }}
                    className="inline-flex min-h-[42px] items-center justify-center rounded-sm border border-stone-line px-4 text-sm font-semibold text-charcoal"
                  >
                    Anulo
                  </button>
                </div>
              </form>
            )}

            {projectsList.length === 0 ? (
              <div className="mt-6 rounded-sm border border-stone-line bg-surface p-8 text-center text-sm text-concrete">
                Nuk ka ende projekte në databazë. Klikoni &ldquo;Shto projekt të
                ri&rdquo; për të krijuar një të tillë.
              </div>
            ) : (
              <div className="mt-6 space-y-3">
                {projectsList.map((project) => (
                  <article
                    key={project.id}
                    className="flex flex-col justify-between gap-4 rounded-sm border border-stone-line bg-surface p-5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase">
                        <span
                          className={`rounded-sm px-2 py-0.5 ${
                            project.published
                              ? "bg-charcoal text-white"
                              : "bg-stone-bg text-concrete"
                          }`}
                        >
                          {project.published ? "I publikuar" : "Draft"}
                        </span>
                        <span className="text-concrete">
                          {getServiceTitle(project.category)} ·{" "}
                          {project.completionYear}
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-[family-name:var(--font-manrope)] text-base font-bold text-charcoal">
                        {project.title}
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(project)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-sm border border-stone-line px-3 text-xs font-semibold text-charcoal hover:border-charcoal"
                      >
                        {project.published ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Hiq nga publikimi</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Publiko</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditProjectForm(project)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-sm border border-stone-line px-3 text-xs font-semibold text-charcoal hover:border-charcoal"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Ndrysho</span>
                      </button>

                      {confirmDeleteProjectId === project.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDeleteProject(project.id)}
                            className="min-h-[36px] rounded-sm bg-brick px-3 text-xs font-semibold text-white"
                          >
                            Konfirmo fshirjen
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteProjectId(null)}
                            className="min-h-[36px] rounded-sm border border-stone-line px-2.5 text-xs font-semibold"
                          >
                            Anulo
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteProjectId(project.id)}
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
            )}
          </section>
        )}
      </main>
    </div>
  );
}
