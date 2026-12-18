"use client";

import { useState, type FormEvent } from "react";
import { Plus, Trash2, Eye, EyeOff, Pencil } from "lucide-react";
import { type ServiceItem } from "@/config/site";
import { PortalHeader } from "@/components/PortalHeader";
import { RequestCategory } from "@/components/RequestCategory";
import type {
  Project,
  ProjectImage,
  ProjectOperationalStatus,
  ProjectPublicationStatus,
  QuoteRequest,
  QuoteStatus,
  WorkerRequestAction,
  WorkerRequestStatus,
} from "@/db/schema";

interface AdminDashboardProps {
  userName: string;
  userEmail: string;
  initialQuotes: QuoteRequest[];
  initialProjects: Project[];
  initialWorkerRequests: AdminWorkerRequest[];
  services: ServiceItem[];
  databaseConfigured: boolean;
}

export interface AdminWorkerRequest {
  id: number;
  action: WorkerRequestAction;
  managerName: string;
  workerId: number | null;
  workerName: string | null;
  requestedName: string | null;
  requestedEmail: string | null;
  status: WorkerRequestStatus;
  createdAt: Date | string;
}

const STATUS_LABELS: Record<QuoteStatus, string> = {
  NEW: "E re",
  CONTACTED: "E kontaktuar",
  QUOTED: "Me ofertë",
  COMPLETED: "E përfunduar",
  APPROVED: "E aprovuar",
  REJECTED: "E refuzuar",
};

const OPERATIONAL_LABELS: Record<ProjectOperationalStatus, string> = {
  PLANNED: "I planifikuar",
  ACTIVE: "Aktiv",
  ON_HOLD: "Në pritje",
  READY_FOR_REVIEW: "Gati për kontroll",
  COMPLETED: "I përfunduar",
};

const PUBLICATION_LABELS: Record<ProjectPublicationStatus, string> = {
  DRAFT: "Draft",
  PENDING_REVIEW: "Në shqyrtim",
  PUBLISHED: "I publikuar",
  ARCHIVED: "I arkivuar",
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
  userName,
  userEmail,
  initialQuotes,
  initialProjects,
  initialWorkerRequests,
  services,
  databaseConfigured,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<"quotes" | "projects" | "workers">("quotes");

  const [quotes, setQuotes] = useState<QuoteRequest[]>(initialQuotes);
  const [statusFilter, setStatusFilter] = useState<QuoteStatus | "ALL">("ALL");
  const [selectedQuoteId, setSelectedQuoteId] = useState<number | null>(null);
  const [confirmDeleteQuoteId, setConfirmDeleteQuoteId] = useState<
    number | null
  >(null);

  const [projectsList, setProjectsList] = useState<Project[]>(initialProjects);
  const [workerRequests, setWorkerRequests] = useState(initialWorkerRequests);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [confirmDeleteProjectId, setConfirmDeleteProjectId] = useState<
    number | null
  >(null);

  async function handleWorkerRequestReview(
    requestId: number,
    status: "APPROVED" | "REJECTED"
  ) {
    setErrorMsg(null);
    setFeedback(null);
    const response = await fetch(`/api/admin/worker-requests/${requestId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = (await response.json().catch(() => null)) as { error?: string } | null;
    if (!response.ok) {
      setErrorMsg(data?.error ?? "Kërkesa nuk u shqyrtua.");
      return;
    }
    setWorkerRequests((current) => current.map((item) => item.id === requestId ? { ...item, status } : item));
    setFeedback(status === "APPROVED" ? "Kërkesa për punëtor u miratua." : "Kërkesa për punëtor u refuzua.");
  }

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState(services[0]?.slug ?? "");
  const [location, setLocation] = useState("");
  const [completionYear, setCompletionYear] = useState(
    String(new Date().getFullYear())
  );
  const [description, setDescription] = useState("");
  const [operationalStatus, setOperationalStatus] =
    useState<ProjectOperationalStatus>("PLANNED");
  const [publicationStatus, setPublicationStatus] =
    useState<ProjectPublicationStatus>("DRAFT");
  const [images, setImages] = useState<ProjectImage[]>([]);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const serviceTitleMap: Record<string, string> = {
    ...Object.fromEntries(services.map((s) => [s.slug, s.title])),
    "te-tjera": "Të tjera",
  };

  const newQuotesCount = quotes.filter((q) => q.status === "NEW").length;
  const publishedProjectsCount = projectsList.filter(
    (p) => p.publicationStatus === "PUBLISHED"
  ).length;

  const filteredQuotes =
    statusFilter === "ALL"
      ? quotes
      : quotes.filter((q) => q.status === statusFilter);

  const selectedQuote =
    quotes.find((q) => q.id === selectedQuoteId) ?? null;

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
    setCategory(services[0]?.slug ?? "");
    setLocation("");
    setCompletionYear(String(new Date().getFullYear()));
    setDescription("");
    setOperationalStatus("PLANNED");
    setPublicationStatus("DRAFT");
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
    setOperationalStatus(project.operationalStatus);
    setPublicationStatus(project.publicationStatus);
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

  function updateImageRow(idx: number, patch: Partial<ProjectImage>) {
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
      operationalStatus,
      publicationStatus,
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

  async function handlePublicationChange(
    project: Project,
    nextStatus: ProjectPublicationStatus
  ) {
    setErrorMsg(null);
    setFeedback(null);
    const res = await fetch(`/api/admin/projects/${project.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ publicationStatus: nextStatus }),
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
      `Statusi i publikimit u vendos: ${PUBLICATION_LABELS[nextStatus]}.`
    );
  }

  async function handleDeleteProject(id: number) {
    setErrorMsg(null);
    setFeedback(null);
    const res = await fetch(`/api/admin/projects/${id}`, {
      method: "DELETE",
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      error?: string;
    } | null;
    if (!res.ok) {
      setErrorMsg(data?.error ?? "Nuk u fshi projekti.");
      setConfirmDeleteProjectId(null);
      return;
    }
    setProjectsList((prev) => prev.filter((p) => p.id !== id));
    setConfirmDeleteProjectId(null);
    setFeedback("Projekti u fshi përfundimisht.");
  }

  return (
    <div className="min-h-screen bg-stone-bg">
      <PortalHeader
        userName={userName}
        userEmail={userEmail}
        role="SUPERADMIN"
      />

      <main className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:px-8">
        {!databaseConfigured && (
          <div
            role="alert"
            className="mb-6 rounded-sm border border-brick bg-surface p-4 text-sm text-charcoal"
          >
            <strong>Vërejtje:</strong> <code>DATABASE_URL</code> nuk është
            konfiguruar.
          </div>
        )}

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
            Kërkesat për projekt ({quotes.length})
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
            Projektet dhe miratimi ({projectsList.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("workers")}
            className={`min-h-[44px] border-b-2 px-4 text-sm font-semibold transition-colors ${
              activeTab === "workers"
                ? "border-brick text-brick"
                : "border-transparent text-concrete hover:text-charcoal"
            }`}
          >
            Kërkesat për punëtorë ({workerRequests.length})
          </button>
        </div>

        {activeTab === "quotes" && (
          <section className="mt-6">
            <div className="flex flex-wrap items-center gap-2">
              {(["ALL", "NEW", "CONTACTED", "QUOTED", "COMPLETED", "APPROVED", "REJECTED"] as const).map(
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
                  {(["APPROVED", "REJECTED", "OTHER"] as const).map((category) => (
                  <RequestCategory key={category} title={category === "APPROVED" ? "Kërkesat e aprovuara" : category === "REJECTED" ? "Kërkesat e refuzuara" : "Kërkesat në shqyrtim / të tjera"}>
                  {filteredQuotes.filter((quote) => category === "OTHER"
                    ? quote.status !== "APPROVED" && quote.status !== "REJECTED"
                    : quote.status === category).map((quote) => (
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
                            {serviceTitleMap[quote.serviceType] ??
                              quote.serviceType}{" "}
                            · {quote.location}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedQuoteId(quote.id)}
                          className="min-h-[36px] rounded-sm border border-stone-line px-3 text-xs font-semibold text-charcoal hover:border-charcoal"
                        >
                          Detajet
                        </button>
                      </div>
                    </article>
                  ))}
                  </RequestCategory>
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
                        {selectedQuote.email && (
                          <div>
                            <dt className="text-xs text-concrete">Emaili</dt>
                            <dd className="font-medium text-charcoal">{selectedQuote.email}</dd>
                          </div>
                        )}
                        <div>
                          <dt className="text-xs text-concrete">Lokacioni</dt>
                          <dd className="font-medium text-charcoal">
                            {selectedQuote.location}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-concrete">Shërbimi</dt>
                          <dd className="font-medium text-charcoal">
                            {serviceTitleMap[selectedQuote.serviceType] ??
                              selectedQuote.serviceType}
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
                            ["NEW", "CONTACTED", "QUOTED", "COMPLETED", "APPROVED", "REJECTED"] as const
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
                              onClick={() =>
                                handleDeleteQuote(selectedQuote.id)
                              }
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

        {activeTab === "projects" && (
          <section className="mt-6">
            <div className="flex items-center justify-between">
              <h2 className="font-[family-name:var(--font-manrope)] text-lg font-bold text-charcoal">
                Projektet dhe miratimi për publikim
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
                      {services.map((s) => (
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
                        max={new Date().getFullYear() + 2}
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

                  <div>
                    <label
                      htmlFor="proj-op-status"
                      className="block text-xs font-semibold text-charcoal uppercase"
                    >
                      Statusi operacional
                    </label>
                    <select
                      id="proj-op-status"
                      value={operationalStatus}
                      onChange={(e) =>
                        setOperationalStatus(
                          e.target.value as ProjectOperationalStatus
                        )
                      }
                      className="mt-1.5 block min-h-[42px] w-full rounded-sm border border-stone-line bg-white px-3 text-sm"
                    >
                      {(
                        [
                          "PLANNED",
                          "ACTIVE",
                          "ON_HOLD",
                          "READY_FOR_REVIEW",
                          "COMPLETED",
                        ] as const
                      ).map((st) => (
                        <option key={st} value={st}>
                          {st} — {OPERATIONAL_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="proj-pub-status"
                      className="block text-xs font-semibold text-charcoal uppercase"
                    >
                      Statusi i publikimit
                    </label>
                    <select
                      id="proj-pub-status"
                      value={publicationStatus}
                      onChange={(e) =>
                        setPublicationStatus(
                          e.target.value as ProjectPublicationStatus
                        )
                      }
                      className="mt-1.5 block min-h-[42px] w-full rounded-sm border border-stone-line bg-white px-3 text-sm"
                    >
                      {(
                        [
                          "DRAFT",
                          "PENDING_REVIEW",
                          "PUBLISHED",
                          "ARCHIVED",
                        ] as const
                      ).map((st) => (
                        <option key={st} value={st}>
                          {st} — {PUBLICATION_LABELS[st]}
                        </option>
                      ))}
                    </select>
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
                Nuk ka ende projekte në databazë.
              </div>
            ) : (
              <div className="mt-6 space-y-3">
                {(["COMPLETED", "INCOMPLETE"] as const).map((group) => (
                <RequestCategory key={group} title={group === "COMPLETED" ? "Projektet e përfunduara" : "Projektet e papërfunduara"}>
                {projectsList.filter((project) => group === "COMPLETED"
                  ? project.operationalStatus === "COMPLETED"
                  : project.operationalStatus !== "COMPLETED").map((project) => (
                  <article
                    key={project.id}
                    className="flex flex-col justify-between gap-4 rounded-sm border border-stone-line bg-surface p-5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase">
                        <span
                          className={`rounded-sm px-2 py-0.5 ${
                            project.publicationStatus === "PUBLISHED"
                              ? "bg-charcoal text-white"
                              : "bg-stone-bg text-concrete"
                          }`}
                        >
                          {PUBLICATION_LABELS[project.publicationStatus]}
                        </span>
                        <span className="rounded-sm border border-stone-line px-2 py-0.5 text-charcoal">
                          {OPERATIONAL_LABELS[project.operationalStatus]}
                        </span>
                        <span className="text-concrete">
                          {serviceTitleMap[project.category] ?? project.category}{" "}
                          · {project.completionYear}
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-[family-name:var(--font-manrope)] text-base font-bold text-charcoal">
                        {project.title}
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {project.publicationStatus === "PUBLISHED" ? (
                        <button
                          type="button"
                          onClick={() =>
                            handlePublicationChange(project, "ARCHIVED")
                          }
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-sm border border-stone-line px-3 text-xs font-semibold text-charcoal hover:border-charcoal"
                        >
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Arkivo</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            handlePublicationChange(project, "PUBLISHED")
                          }
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-sm bg-charcoal px-3 text-xs font-semibold text-white hover:bg-charcoal/90"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Mirato &amp; Publiko</span>
                        </button>
                      )}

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
                </RequestCategory>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === "workers" && (
          <section className="mt-6">
            <h2 className="font-[family-name:var(--font-manrope)] text-lg font-bold text-charcoal">
              Kërkesat për shtim ose largim të punëtorëve
            </h2>
            {workerRequests.every((request) => request.status !== "PENDING") ? (
              <p className="mt-4 rounded-sm border border-stone-line bg-surface p-6 text-sm text-concrete">
                Nuk ka kërkesa për punëtorë në pritje.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {workerRequests.filter((request) => request.status === "PENDING").map((request) => (
                  <li key={request.id} className="rounded-sm border border-stone-line bg-surface p-5">
                    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                      <div>
                        <p className="text-xs font-semibold uppercase text-brick">
                          {request.action === "ADD" ? "Kërkesë për shtim" : "Kërkesë për largim"}
                        </p>
                        <h3 className="mt-1 font-semibold text-charcoal">
                          {request.action === "ADD"
                            ? request.requestedName ?? "Emri i punëtorit mungon"
                            : request.workerName ?? "Punëtor"}
                        </h3>
                        {request.action === "ADD" && (
                          <p className="mt-0.5 text-sm text-concrete">
                            Emaili: {request.requestedEmail ?? "Nuk është dhënë"}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-concrete">
                          Kërkoi: {request.managerName} · {new Date(request.createdAt).toLocaleString("sq-AL")}
                        </p>
                        {request.action === "ADD" && (
                          <p className="mt-1 text-xs text-concrete">
                            Fjalëkalimi është vendosur nga menaxheri; aprovojeni ose refuzojeni kërkesën.
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleWorkerRequestReview(request.id, "APPROVED")}
                          className="min-h-[38px] rounded-sm bg-charcoal px-3 text-xs font-semibold text-white"
                        >
                          Aprovo
                        </button>
                        <button
                          type="button"
                          onClick={() => handleWorkerRequestReview(request.id, "REJECTED")}
                          className="min-h-[38px] rounded-sm border border-brick px-3 text-xs font-semibold text-brick"
                        >
                          Refuzo
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              {(["APPROVED", "REJECTED"] as const).map((status) => (
                <RequestCategory key={status} title={status === "APPROVED" ? "Kërkesat për punëtorë të aprovuara" : "Kërkesat për punëtorë të refuzuara"}>
                  {workerRequests.filter((request) => request.status === status).map((request) => (
                    <article key={request.id} className="rounded-sm border border-stone-line p-4">
                      <p className="text-xs font-semibold uppercase text-brick">{request.action === "ADD" ? "Shtim punëtori" : "Largim punëtori"}</p>
                      <h3 className="mt-1 font-semibold text-charcoal">{request.action === "ADD" ? request.requestedName ?? "Punëtor" : request.workerName ?? "Punëtor"}</h3>
                      {request.action === "ADD" && <p className="text-sm text-concrete">{request.requestedEmail}</p>}
                      <p className="mt-1 text-xs text-concrete">Kërkoi: {request.managerName} · {new Date(request.createdAt).toLocaleString("sq-AL")}</p>
                    </article>
                  ))}
                </RequestCategory>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
