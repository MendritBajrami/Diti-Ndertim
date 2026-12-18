"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { Plus } from "lucide-react";
import { type ServiceItem } from "@/config/site";
import { PortalHeader } from "@/components/PortalHeader";
import { RequestCategory } from "@/components/RequestCategory";
import type {
  Project,
  ProjectAssignment,
  ProjectOperationalStatus,
  ProjectTask,
  ProjectUpdate,
  QuoteRequest,
  QuoteStatus,
  TaskStatus,
  UserRole,
} from "@/db/schema";

export interface WorkerOption {
  id: number;
  name: string;
  email: string;
}

export interface UpdateWithAuthor extends ProjectUpdate {
  authorName: string;
}

interface ManagerDashboardProps {
  userName: string;
  userEmail: string;
  role: UserRole;
  initialQuotes: QuoteRequest[];
  initialProjects: Project[];
  workers: WorkerOption[];
  initialAssignments: ProjectAssignment[];
  initialTasks: ProjectTask[];
  initialUpdates: UpdateWithAuthor[];
  services: ServiceItem[];
}

const OP_LABELS: Record<ProjectOperationalStatus, string> = {
  PLANNED: "I planifikuar",
  ACTIVE: "Aktiv",
  ON_HOLD: "Në pritje",
  READY_FOR_REVIEW: "Gati për kontroll",
  COMPLETED: "I përfunduar",
};

const TASK_LABELS: Record<TaskStatus, string> = {
  TODO: "Për t'u bërë",
  IN_PROGRESS: "Në proces",
  READY_FOR_REVIEW: "Gati për kontroll",
  DONE: "E përfunduar",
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

export function ManagerDashboard({
  userName,
  userEmail,
  role,
  initialQuotes,
  initialProjects,
  workers,
  initialAssignments,
  initialTasks,
  initialUpdates,
  services,
}: ManagerDashboardProps) {
  const [tab, setTab] = useState<"overview" | "quotes" | "projects">(
    "overview"
  );
  const [quotes, setQuotes] = useState(initialQuotes);
  const [projectsList, setProjectsList] = useState(initialProjects);
  const [assignments, setAssignments] = useState(initialAssignments);
  const [tasks, setTasks] = useState(initialTasks);
  const [updates, setUpdates] = useState(initialUpdates);

  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(
    initialProjects[0]?.id ?? null
  );
  const [showNewProject, setShowNewProject] = useState(false);

  const [pTitle, setPTitle] = useState("");
  const [pSlug, setPSlug] = useState("");
  const [pCategory, setPCategory] = useState(services[0]?.slug ?? "");
  const [pLocation, setPLocation] = useState("");
  const [pYear, setPYear] = useState(String(new Date().getFullYear()));
  const [pDesc, setPDesc] = useState("");

  const [assignWorkerId, setAssignWorkerId] = useState(
    workers[0]?.id ? String(workers[0].id) : ""
  );
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskWorkerId, setTaskWorkerId] = useState("");
  const [noteContent, setNoteContent] = useState("");

  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const newQuotes = quotes.filter((q) => q.status === "NEW");
  const activeProjects = projectsList.filter(
    (p) => p.operationalStatus === "ACTIVE"
  );
  const selectedProject =
    projectsList.find((p) => p.id === selectedProjectId) ?? null;

  const projectAssignments = assignments.filter(
    (a) => a.projectId === selectedProjectId && a.active
  );
  const projectTasks = tasks.filter((t) => t.projectId === selectedProjectId);
  const projectUpdates = updates.filter(
    (u) => u.projectId === selectedProjectId
  );

  const workerNameMap = Object.fromEntries(workers.map((w) => [w.id, w.name]));

  async function handleQuoteStatus(id: number, status: QuoteStatus) {
    setError(null);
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
      setError(data?.error ?? "Nuk u përditësua kërkesa.");
      return;
    }
    setQuotes((prev) => prev.map((q) => (q.id === id ? data.quote! : q)));
    setFeedback("Statusi i kërkesës u përditësua.");
  }

  async function handleCreateProject(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: pTitle,
          slug: pSlug,
          category: pCategory,
          location: pLocation,
          completionYear: Number(pYear),
          description: pDesc,
          operationalStatus: "ACTIVE",
          publicationStatus: "DRAFT",
          images: [],
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        project?: Project;
        error?: string;
      } | null;
      if (!res.ok || !data?.project) {
        setError(data?.error ?? "Nuk u krijua projekti.");
        return;
      }
      setProjectsList((prev) => [data.project!, ...prev]);
      setSelectedProjectId(data.project.id);
      setShowNewProject(false);
      setPTitle("");
      setPSlug("");
      setPLocation("");
      setPDesc("");
      setFeedback("Projekti i brendshëm u krijua.");
    } finally {
      setBusy(false);
    }
  }

  async function handleOperationalStatus(
    projectId: number,
    operationalStatus: ProjectOperationalStatus
  ) {
    setError(null);
    setFeedback(null);
    const res = await fetch(`/api/admin/projects/${projectId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ operationalStatus }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      project?: Project;
      error?: string;
    } | null;
    if (!res.ok || !data?.project) {
      setError(data?.error ?? "Nuk u përditësua statusi i projektit.");
      return;
    }
    setProjectsList((prev) =>
      prev.map((p) => (p.id === projectId ? data.project! : p))
    );
    setFeedback("Statusi operacional i projektit u përditësua.");
  }

  async function handleAssignWorker() {
    if (!selectedProjectId || !assignWorkerId) return;
    setError(null);
    setFeedback(null);
    const res = await fetch("/api/manager/assignments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId: selectedProjectId,
        workerId: Number(assignWorkerId),
        active: true,
      }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      assignment?: ProjectAssignment;
      error?: string;
    } | null;
    if (!res.ok || !data?.assignment) {
      setError(data?.error ?? "Nuk u caktua punëtori.");
      return;
    }
    setAssignments((prev) => {
      const exists = prev.some((a) => a.id === data.assignment!.id);
      return exists
        ? prev.map((a) =>
            a.id === data.assignment!.id ? data.assignment! : a
          )
        : [data.assignment!, ...prev];
    });
    setFeedback("Punëtori u caktua në projekt.");
  }

  async function handleUnassignWorker(workerId: number) {
    if (!selectedProjectId) return;
    setError(null);
    setFeedback(null);
    const res = await fetch("/api/manager/assignments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId: selectedProjectId,
        workerId,
        active: false,
      }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      assignment?: ProjectAssignment;
      error?: string;
    } | null;
    if (!res.ok || !data?.assignment) {
      setError(data?.error ?? "Nuk u hoq caktimi i punëtorit.");
      return;
    }
    setAssignments((prev) =>
      prev.map((a) => (a.id === data.assignment!.id ? data.assignment! : a))
    );
    setFeedback("Punëtori u hoq nga projekti.");
  }

  async function handleSendForReview(projectId: number) {
    setError(null);
    setFeedback(null);
    const res = await fetch(`/api/admin/projects/${projectId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ publicationStatus: "PENDING_REVIEW" }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      project?: Project;
      error?: string;
    } | null;
    if (!res.ok || !data?.project) {
      setError(data?.error ?? "Nuk u dërgua projekti për miratim.");
      return;
    }
    setProjectsList((prev) =>
      prev.map((p) => (p.id === projectId ? data.project! : p))
    );
    setFeedback("Projekti u dërgua te Superadmini për miratim publikimi.");
  }

  async function handleCreateTask(e: FormEvent) {
    e.preventDefault();
    if (!selectedProjectId) return;
    setError(null);
    setFeedback(null);
    const res = await fetch("/api/manager/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId: selectedProjectId,
        title: taskTitle,
        description: taskDesc,
        assignedToId: taskWorkerId ? Number(taskWorkerId) : null,
      }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      task?: ProjectTask;
      error?: string;
    } | null;
    if (!res.ok || !data?.task) {
      setError(data?.error ?? "Nuk u krijua detyra.");
      return;
    }
    setTasks((prev) => [data.task!, ...prev]);
    setTaskTitle("");
    setTaskDesc("");
    setTaskWorkerId("");
    setFeedback("Detyra u shtua.");
  }

  async function handleTaskStatus(taskId: number, status: TaskStatus) {
    setError(null);
    const res = await fetch(`/api/manager/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      task?: ProjectTask;
      error?: string;
    } | null;
    if (!res.ok || !data?.task) {
      setError(data?.error ?? "Nuk u përditësua detyra.");
      return;
    }
    setTasks((prev) => prev.map((t) => (t.id === taskId ? data.task! : t)));
  }

  async function handleAddNote(e: FormEvent) {
    e.preventDefault();
    if (!selectedProjectId || !noteContent.trim()) return;
    setError(null);
    setFeedback(null);
    const res = await fetch("/api/manager/updates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId: selectedProjectId,
        type: "MANAGER_NOTE",
        content: noteContent,
      }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      update?: ProjectUpdate;
      error?: string;
    } | null;
    if (!res.ok || !data?.update) {
      setError(data?.error ?? "Nuk u shtua komenti.");
      return;
    }
    setUpdates((prev) => [
      { ...data.update!, authorName: userName },
      ...prev,
    ]);
    setNoteContent("");
    setFeedback("Udhëzimi u shtua në raportet e projektit.");
  }

  return (
    <div className="min-h-screen bg-stone-bg">
      <PortalHeader userName={userName} userEmail={userEmail} role={role} />

      <main className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:px-8">
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-sm border border-stone-line bg-surface p-5">
            <p className="text-xs font-semibold text-concrete uppercase">
              Kërkesa të reja
            </p>
            <p className="mt-2 font-[family-name:var(--font-manrope)] text-3xl font-bold text-brick">
              {newQuotes.length}
            </p>
          </div>
          <div className="rounded-sm border border-stone-line bg-surface p-5">
            <p className="text-xs font-semibold text-concrete uppercase">
              Projekte aktive
            </p>
            <p className="mt-2 font-[family-name:var(--font-manrope)] text-3xl font-bold text-charcoal">
              {activeProjects.length}
            </p>
          </div>
          <div className="rounded-sm border border-stone-line bg-surface p-5">
            <p className="text-xs font-semibold text-concrete uppercase">
              Detyra gjithsej
            </p>
            <p className="mt-2 font-[family-name:var(--font-manrope)] text-3xl font-bold text-charcoal">
              {tasks.length}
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
        {error && (
          <div
            role="alert"
            className="mt-6 rounded-sm border border-brick bg-brick/5 px-4 py-3 text-sm font-medium text-brick"
          >
            {error}
          </div>
        )}

        <div className="mt-8 flex gap-2 border-b border-stone-line">
          <button
            type="button"
            onClick={() => setTab("overview")}
            className={`min-h-[44px] border-b-2 px-4 text-sm font-semibold ${
              tab === "overview"
                ? "border-brick text-brick"
                : "border-transparent text-concrete"
            }`}
          >
            Përmbledhje &amp; Raportet
          </button>
          <button
            type="button"
            onClick={() => setTab("quotes")}
            className={`min-h-[44px] border-b-2 px-4 text-sm font-semibold ${
              tab === "quotes"
                ? "border-brick text-brick"
                : "border-transparent text-concrete"
            }`}
          >
            Kërkesat ({quotes.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("projects")}
            className={`min-h-[44px] border-b-2 px-4 text-sm font-semibold ${
              tab === "projects"
                ? "border-brick text-brick"
                : "border-transparent text-concrete"
            }`}
          >
            Projektet, Detyrat &amp; Punëtorët
          </button>
        </div>

        {tab === "overview" && (
          <section className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="rounded-sm border border-stone-line bg-surface p-6">
              <h2 className="font-[family-name:var(--font-manrope)] text-lg font-bold text-charcoal">
                Raportet e fundit nga terreni
              </h2>
              {updates.length === 0 ? (
                <p className="mt-4 text-sm text-concrete">
                  Ende nuk ka raporte të dërguara.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {updates.slice(0, 8).map((u) => (
                    <li
                      key={u.id}
                      className="border-b border-stone-line pb-3 text-sm last:border-b-0"
                    >
                      <div className="flex items-center justify-between text-xs text-concrete">
                        <span className="font-semibold text-brick uppercase">
                          {u.type}
                        </span>
                        <span>
                          {u.authorName} ·{" "}
                          {new Date(u.createdAt).toLocaleDateString("sq-AL")}
                        </span>
                      </div>
                      <p className="mt-1 text-charcoal">{u.content}</p>
                      {Array.isArray(u.images) && u.images.length > 0 && (
                        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {u.images.map((img, idx) => (
                            <div
                              key={idx}
                              className="relative aspect-[4/3] overflow-hidden rounded-sm border border-stone-line bg-stone-bg"
                            >
                              <Image
                                src={img}
                                alt={`Foto e raportit ${idx + 1}`}
                                fill
                                unoptimized
                                className="object-cover"
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-sm border border-stone-line bg-surface p-6">
              <h2 className="font-[family-name:var(--font-manrope)] text-lg font-bold text-charcoal">
                Kërkesat e reja për kontakt
              </h2>
              {newQuotes.length === 0 ? (
                <p className="mt-4 text-sm text-concrete">
                  Nuk ka kërkesa të reja në pritje.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {newQuotes.slice(0, 6).map((q) => (
                    <li
                      key={q.id}
                      className="border-b border-stone-line pb-3 text-sm last:border-b-0"
                    >
                      <p className="font-semibold text-charcoal">
                        {q.name} — {q.phone}
                      </p>
                      <p className="text-xs text-concrete">
                        {q.location}{" · "}
                        {q.serviceType === "te-tjera"
                          ? "Të tjera"
                          : q.serviceType}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}

        {tab === "quotes" && (
          <section className="mt-6 space-y-4">
            {([
              { title: "Kërkesat e aprovuara", status: "APPROVED" },
              { title: "Kërkesat e refuzuara", status: "REJECTED" },
              { title: "Kërkesat e tjera", status: "OTHER" },
            ] as const).map((category) => (
            <RequestCategory key={category.status} title={category.title}>
            {quotes.filter((quote) => category.status === "OTHER"
              ? quote.status !== "APPROVED" && quote.status !== "REJECTED"
              : quote.status === category.status).map((q) => (
              <article
                key={q.id}
                className="flex flex-col justify-between gap-4 rounded-sm border border-stone-line bg-surface p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-xs font-semibold text-brick uppercase">
                    {q.status} · {q.location}
                  </p>
                  <h3 className="mt-1 font-[family-name:var(--font-manrope)] text-base font-bold text-charcoal">
                    {q.name} — {q.phone}
                  </h3>
                  {q.email && <p className="mt-0.5 text-xs text-concrete">Emaili: {q.email}</p>}
                  <p className="mt-1 text-sm text-concrete">{q.description}</p>
                </div>
                <select
                  aria-label={`Statusi për ${q.name}`}
                  value={q.status}
                  onChange={(e) =>
                    handleQuoteStatus(q.id, e.target.value as QuoteStatus)
                  }
                  className="min-h-[40px] rounded-sm border border-stone-line bg-white px-3 text-xs font-semibold"
                >
                  {(["NEW", "CONTACTED", "QUOTED", "COMPLETED", "APPROVED", "REJECTED"] as const).map(
                    (st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    )
                  )}
                </select>
              </article>
            ))}
            </RequestCategory>
            ))}
          </section>
        )}

        {tab === "projects" && (
          <section className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <label
                  htmlFor="mgr-project-select"
                  className="text-xs font-semibold text-charcoal uppercase"
                >
                  Projekti:
                </label>
                <select
                  id="mgr-project-select"
                  value={selectedProjectId ?? ""}
                  onChange={(e) =>
                    setSelectedProjectId(Number(e.target.value) || null)
                  }
                  disabled={projectsList.length === 0}
                  className="min-h-[40px] min-w-48 rounded-sm border border-stone-line bg-surface px-3 text-sm font-medium disabled:cursor-not-allowed disabled:text-concrete"
                >
                  <option value="" disabled>
                    {projectsList.length === 0
                      ? "Nuk ka projekte ende"
                      : "Zgjidhni projektin..."}
                  </option>
                  {projectsList.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({OP_LABELS[p.operationalStatus]})
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => setShowNewProject((prev) => !prev)}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-sm bg-brick px-4 text-xs font-semibold text-white hover:bg-brick-hover"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Projekt i ri i brendshëm</span>
              </button>
            </div>

            {showNewProject && (
              <form
                onSubmit={handleCreateProject}
                className="mt-6 rounded-sm border border-stone-line bg-surface p-6"
              >
                <h2 className="font-[family-name:var(--font-manrope)] text-base font-bold text-charcoal">
                  Krijo projekt të brendshëm
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    placeholder="Titulli i projektit"
                    value={pTitle}
                    onChange={(e) => {
                      setPTitle(e.target.value);
                      setPSlug(slugify(e.target.value));
                    }}
                    className="min-h-[40px] rounded-sm border border-stone-line bg-white px-3 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="slug-i-projektit"
                    value={pSlug}
                    onChange={(e) => setPSlug(e.target.value)}
                    className="min-h-[40px] rounded-sm border border-stone-line bg-white px-3 text-sm"
                  />
                  <select
                    value={pCategory}
                    onChange={(e) => setPCategory(e.target.value)}
                    className="min-h-[40px] rounded-sm border border-stone-line bg-white px-3 text-sm"
                  >
                    {services.map((s) => (
                      <option key={s.slug} value={s.slug}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Lokacioni (ops.)"
                      value={pLocation}
                      onChange={(e) => setPLocation(e.target.value)}
                      className="min-h-[40px] rounded-sm border border-stone-line bg-white px-3 text-sm"
                    />
                    <input
                      type="number"
                      required
                      value={pYear}
                      onChange={(e) => setPYear(e.target.value)}
                      className="min-h-[40px] rounded-sm border border-stone-line bg-white px-3 text-sm"
                    />
                  </div>
                  <textarea
                    rows={3}
                    required
                    placeholder="Përshkrimi i punimeve..."
                    value={pDesc}
                    onChange={(e) => setPDesc(e.target.value)}
                    className="rounded-sm border border-stone-line bg-white p-3 text-sm sm:col-span-2"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="mt-4 min-h-[40px] rounded-sm bg-brick px-4 text-xs font-semibold text-white"
                >
                  Ruaj projektin
                </button>
              </form>
            )}

            {selectedProject && (
              <div className="mt-6 grid gap-6 lg:grid-cols-12">
                <div className="space-y-6 lg:col-span-7">
                  <div className="rounded-sm border border-stone-line bg-surface p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-[family-name:var(--font-manrope)] text-base font-bold text-charcoal">
                          {selectedProject.title}
                        </h3>
                        <p className="mt-0.5 text-xs text-concrete">
                          Publikimi: {selectedProject.publicationStatus}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {selectedProject.publicationStatus === "DRAFT" && (
                          <button
                            type="button"
                            onClick={() =>
                              handleSendForReview(selectedProject.id)
                            }
                            className="min-h-[38px] rounded-sm border border-brick px-3 text-xs font-semibold text-brick hover:bg-brick/5"
                          >
                            Dërgo për miratim
                          </button>
                        )}
                        <select
                          aria-label="Statusi operacional"
                          value={selectedProject.operationalStatus}
                          onChange={(e) =>
                            handleOperationalStatus(
                              selectedProject.id,
                              e.target.value as ProjectOperationalStatus
                            )
                          }
                          className="min-h-[38px] rounded-sm border border-stone-line bg-white px-3 text-xs font-semibold"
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
                              {OP_LABELS[st]}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Detyrat */}
                  <div className="rounded-sm border border-stone-line bg-surface p-5">
                    <h4 className="text-xs font-semibold text-charcoal uppercase">
                      Detyrat e projektit ({projectTasks.length})
                    </h4>

                    <form
                      onSubmit={handleCreateTask}
                      className="mt-4 grid gap-3 border-b border-stone-line pb-4"
                    >
                      <input
                        type="text"
                        required
                        placeholder="Titulli i detyrës së re"
                        value={taskTitle}
                        onChange={(e) => setTaskTitle(e.target.value)}
                        className="min-h-[40px] rounded-sm border border-stone-line bg-white px-3 text-sm"
                      />
                      <textarea
                        rows={2}
                        required
                        placeholder="Udhëzimi ose përshkrimi i detyrës"
                        value={taskDesc}
                        onChange={(e) => setTaskDesc(e.target.value)}
                        className="rounded-sm border border-stone-line bg-white p-2.5 text-sm"
                      />
                      <div className="flex flex-wrap gap-2">
                        <select
                          value={taskWorkerId}
                          onChange={(e) => setTaskWorkerId(e.target.value)}
                          className="min-h-[40px] flex-1 rounded-sm border border-stone-line bg-white px-3 text-sm"
                        >
                          <option value="">Pa punëtor të caktuar</option>
                          {workers.map((w) => (
                            <option key={w.id} value={w.id}>
                              {w.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="submit"
                          className="min-h-[40px] rounded-sm bg-charcoal px-4 text-xs font-semibold text-white"
                        >
                          Shto detyrën
                        </button>
                      </div>
                    </form>

                    <ul className="mt-4 space-y-3">
                      {projectTasks.map((t) => (
                        <li
                          key={t.id}
                          className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-line pb-3 last:border-b-0"
                        >
                          <div>
                            <p className="text-sm font-semibold text-charcoal">
                              {t.title}
                            </p>
                            <p className="text-xs text-concrete">
                              {t.assignedToId
                                ? `Punëtor: ${workerNameMap[t.assignedToId] ?? "I caktuar"}`
                                : "Pa caktim"}
                            </p>
                          </div>
                          <select
                            value={t.status}
                            onChange={(e) =>
                              handleTaskStatus(
                                t.id,
                                e.target.value as TaskStatus
                              )
                            }
                            className="min-h-[36px] rounded-sm border border-stone-line bg-white px-2.5 text-xs font-semibold"
                          >
                            {(
                              [
                                "TODO",
                                "IN_PROGRESS",
                                "READY_FOR_REVIEW",
                                "DONE",
                              ] as const
                            ).map((st) => (
                              <option key={st} value={st}>
                                {TASK_LABELS[st]}
                              </option>
                            ))}
                          </select>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Caktimet dhe Komentet */}
                <div className="space-y-6 lg:col-span-5">
                  <div className="rounded-sm border border-stone-line bg-surface p-5">
                    <h4 className="text-xs font-semibold text-charcoal uppercase">
                      Punëtorët e caktuar
                    </h4>
                    <div className="mt-3 flex gap-2">
                      <select
                        value={assignWorkerId}
                        onChange={(e) => setAssignWorkerId(e.target.value)}
                        className="min-h-[40px] flex-1 rounded-sm border border-stone-line bg-white px-3 text-sm"
                      >
                        {workers.length === 0 ? (
                          <option value="">Nuk ka punëtorë aktivë</option>
                        ) : (
                          workers.map((w) => (
                            <option key={w.id} value={w.id}>
                              {w.name}
                            </option>
                          ))
                        )}
                      </select>
                      <button
                        type="button"
                        onClick={handleAssignWorker}
                        disabled={workers.length === 0}
                        className="min-h-[40px] rounded-sm bg-brick px-4 text-xs font-semibold text-white disabled:opacity-50"
                      >
                        Cakto
                      </button>
                    </div>
                    <ul className="mt-4 space-y-2 text-sm">
                      {projectAssignments.map((a) => (
                        <li
                          key={a.id}
                          className="flex items-center justify-between gap-2 text-charcoal"
                        >
                          <span>
                            • {workerNameMap[a.workerId] ?? `Punëtor #${a.workerId}`}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleUnassignWorker(a.workerId)}
                            className="text-xs font-semibold text-brick hover:text-brick-hover"
                          >
                            Hiq
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-sm border border-stone-line bg-surface p-5">
                    <h4 className="text-xs font-semibold text-charcoal uppercase">
                      Raportet dhe udhëzimet
                    </h4>
                    <form onSubmit={handleAddNote} className="mt-3 space-y-2">
                      <textarea
                        rows={2}
                        required
                        placeholder="Shto koment ose udhëzim për ekipin..."
                        value={noteContent}
                        onChange={(e) => setNoteContent(e.target.value)}
                        className="w-full rounded-sm border border-stone-line bg-white p-2.5 text-sm"
                      />
                      <button
                        type="submit"
                        className="min-h-[38px] rounded-sm bg-charcoal px-4 text-xs font-semibold text-white"
                      >
                        Dërgo udhëzim
                      </button>
                    </form>
                    <ul className="mt-4 space-y-3">
                      {projectUpdates.map((u) => (
                        <li
                          key={u.id}
                          className="border-t border-stone-line pt-2.5 text-xs"
                        >
                          <p className="font-semibold text-brick uppercase">
                            {u.type} · {u.authorName}
                          </p>
                          <p className="mt-1 text-sm text-charcoal">
                            {u.content}
                          </p>
                          {Array.isArray(u.images) && u.images.length > 0 && (
                            <div className="mt-2 grid grid-cols-2 gap-2">
                              {u.images.map((img, idx) => (
                                <div
                                  key={idx}
                                  className="relative aspect-[4/3] overflow-hidden rounded-sm border border-stone-line bg-stone-bg"
                                >
                                  <Image
                                    src={img}
                                    alt={`Foto e raportit ${idx + 1}`}
                                    fill
                                    unoptimized
                                    className="object-cover"
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
