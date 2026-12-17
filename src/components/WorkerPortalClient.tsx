"use client";

import { useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { PortalHeader } from "@/components/PortalHeader";
import type {
  Project,
  ProjectTask,
  ProjectUpdate,
  TaskStatus,
  UserRole,
} from "@/db/schema";

interface WorkerPortalClientProps {
  userName: string;
  userEmail: string;
  role: UserRole;
  assignedProjects: Project[];
  initialTasks: ProjectTask[];
  initialUpdates: ProjectUpdate[];
}

const TASK_LABELS: Record<TaskStatus, string> = {
  TODO: "Për t'u bërë",
  IN_PROGRESS: "Në proces",
  READY_FOR_REVIEW: "Gati për kontroll",
  DONE: "E përfunduar",
};

export function WorkerPortalClient({
  userName,
  userEmail,
  role,
  assignedProjects,
  initialTasks,
  initialUpdates,
}: WorkerPortalClientProps) {
  const [tasks, setTasks] = useState(initialTasks);
  const [updates, setUpdates] = useState(initialUpdates);

  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    assignedProjects[0]?.id ? String(assignedProjects[0].id) : ""
  );
  const [reportType, setReportType] = useState<
    "DAILY_REPORT" | "BLOCKER" | "MATERIAL_REQUEST"
  >("DAILY_REPORT");
  const [reportContent, setReportContent] = useState("");
  const [reportImages, setReportImages] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleTaskUpdate(
    taskId: number,
    status: "TODO" | "IN_PROGRESS" | "READY_FOR_REVIEW"
  ) {
    setFeedback(null);
    setError(null);
    const res = await fetch(`/api/worker/tasks/${taskId}`, {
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
    setFeedback(`Detyra u kalua në: ${TASK_LABELS[status]}.`);
  }

  async function handleSubmitReport(e: FormEvent) {
    e.preventDefault();
    if (!selectedProjectId || busy) return;
    setBusy(true);
    setFeedback(null);
    setError(null);

    try {
      const res = await fetch("/api/worker/updates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: Number(selectedProjectId),
          type: reportType,
          content: reportContent,
          images: reportImages,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        update?: ProjectUpdate;
        error?: string;
      } | null;

      if (!res.ok || !data?.update) {
        setError(data?.error ?? "Nuk u dërgua raporti.");
        return;
      }

      setUpdates((prev) => [data.update!, ...prev]);
      setReportContent("");
      setReportImages([]);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setFeedback("Raporti u dërgua me sukses.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-stone-bg pb-12">
      <PortalHeader userName={userName} userEmail={userEmail} role={role} />

      <main className="mx-auto max-w-[960px] px-4 py-6 sm:px-6 lg:px-8">
        {feedback && (
          <div
            role="status"
            className="mb-5 rounded-sm border border-charcoal bg-surface px-4 py-3 text-sm font-medium text-charcoal"
          >
            {feedback}
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="mb-5 rounded-sm border border-brick bg-brick/5 px-4 py-3 text-sm font-medium text-brick"
          >
            {error}
          </div>
        )}

        {assignedProjects.length === 0 ? (
          <div className="rounded-sm border border-stone-line bg-surface p-8 text-center">
            <h1 className="font-[family-name:var(--font-manrope)] text-xl font-bold text-charcoal">
              Nuk keni projekte të caktuara aktualisht
            </h1>
            <p className="mt-2 text-sm text-concrete">
              Kur menaxheri t&apos;ju caktojë në një projekt, detyrat dhe
              raportimi do të shfaqen këtu.
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Projektet e caktuara */}
            <section>
              <h1 className="font-[family-name:var(--font-manrope)] text-xl font-bold text-charcoal">
                Projektet e mia ({assignedProjects.length})
              </h1>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {assignedProjects.map((project) => (
                  <article
                    key={project.id}
                    className="rounded-sm border border-stone-line bg-surface p-5"
                  >
                    <p className="text-[11px] font-semibold tracking-[0.12em] text-brick uppercase">
                      {project.operationalStatus}
                    </p>
                    <h2 className="mt-1 font-[family-name:var(--font-manrope)] text-base font-bold text-charcoal">
                      {project.title}
                    </h2>
                    {project.location && (
                      <p className="mt-1 text-xs text-concrete">
                        Lokacioni: {project.location}
                      </p>
                    )}
                    <p className="mt-2 line-clamp-3 text-sm text-concrete">
                      {project.description}
                    </p>
                  </article>
                ))}
              </div>
            </section>

            {/* Detyrat e caktuara */}
            <section>
              <h2 className="font-[family-name:var(--font-manrope)] text-xl font-bold text-charcoal">
                Detyrat e mia ({tasks.length})
              </h2>
              {tasks.length === 0 ? (
                <p className="mt-3 rounded-sm border border-stone-line bg-surface p-6 text-sm text-concrete">
                  Nuk keni detyra të caktuara në këto projekte.
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  {tasks.map((task) => (
                    <article
                      key={task.id}
                      className="rounded-sm border border-stone-line bg-surface p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-[family-name:var(--font-manrope)] text-base font-bold text-charcoal">
                          {task.title}
                        </h3>
                        <span className="rounded-sm bg-stone-bg px-2.5 py-1 text-xs font-semibold text-charcoal">
                          {TASK_LABELS[task.status]}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-concrete">
                        {task.description}
                      </p>

                      {task.status !== "DONE" && (
                        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                          <button
                            type="button"
                            onClick={() => handleTaskUpdate(task.id, "TODO")}
                            className={`min-h-[48px] rounded-sm border px-3 text-xs font-semibold uppercase ${
                              task.status === "TODO"
                                ? "border-charcoal bg-charcoal text-white"
                                : "border-stone-line bg-white text-charcoal"
                            }`}
                          >
                            Për t&apos;u bërë
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleTaskUpdate(task.id, "IN_PROGRESS")
                            }
                            className={`min-h-[48px] rounded-sm border px-3 text-xs font-semibold uppercase ${
                              task.status === "IN_PROGRESS"
                                ? "border-charcoal bg-charcoal text-white"
                                : "border-stone-line bg-white text-charcoal"
                            }`}
                          >
                            Në proces
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleTaskUpdate(task.id, "READY_FOR_REVIEW")
                            }
                            className={`min-h-[48px] rounded-sm border px-3 text-xs font-semibold uppercase ${
                              task.status === "READY_FOR_REVIEW"
                                ? "border-brick bg-brick text-white"
                                : "border-brick text-brick"
                            }`}
                          >
                            Gati për kontroll
                          </button>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Formular i shpejtë për raportim në terren */}
            <section className="rounded-sm border border-stone-line bg-surface p-6">
              <h2 className="font-[family-name:var(--font-manrope)] text-lg font-bold text-charcoal">
                Dërgo raport nga terreni
              </h2>

              <form onSubmit={handleSubmitReport} className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="w-proj"
                    className="block text-xs font-semibold text-charcoal uppercase"
                  >
                    Projekti
                  </label>
                  <select
                    id="w-proj"
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                    className="mt-1.5 block min-h-[48px] w-full rounded-sm border border-stone-line bg-white px-3 text-sm"
                  >
                    {assignedProjects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-charcoal uppercase">
                    Lloji i raportit
                  </span>
                  <div className="mt-2 grid gap-2 sm:grid-cols-3">
                    {(
                      [
                        { id: "DAILY_REPORT", label: "Raport ditor" },
                        { id: "BLOCKER", label: "Pengesë" },
                        { id: "MATERIAL_REQUEST", label: "Kërkesë materiali" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setReportType(opt.id)}
                        className={`min-h-[48px] rounded-sm border px-3 text-xs font-semibold uppercase ${
                          reportType === opt.id
                            ? "border-charcoal bg-charcoal text-white"
                            : "border-stone-line bg-white text-charcoal"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="w-content"
                    className="block text-xs font-semibold text-charcoal uppercase"
                  >
                    Përshkrimi *
                  </label>
                  <textarea
                    id="w-content"
                    rows={4}
                    required
                    minLength={3}
                    value={reportContent}
                    onChange={(e) => setReportContent(e.target.value)}
                    placeholder="Shkruani punën e kryer sot, pengesat ose materialet që nevojiten..."
                    className="mt-1.5 block w-full rounded-sm border border-stone-line bg-white p-3 text-sm"
                  />
                </div>

                <div className="rounded-sm border border-stone-line bg-stone-bg p-3 text-xs text-concrete">
                  <label htmlFor="w-photos" className="font-semibold text-charcoal">
                    Foto nga puna (opsionale)
                  </label>
                  <p className="mt-1">
                    Mund të zgjidhni foto nga galeria ose skedarët e telefonit (max 4 foto, deri 2MB secila).
                  </p>
                  <input
                    ref={fileInputRef}
                    id="w-photos"
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => {
                      setError(null);
                      const files = Array.from(e.target.files ?? []).slice(0, 4);
                      if (files.length === 0) {
                        setReportImages([]);
                        return;
                      }
                      const allowedTypes = new Set([
                        "image/jpeg",
                        "image/jpg",
                        "image/png",
                        "image/webp",
                        "image/gif",
                      ]);
                      const unsupported = files.find(
                        (f) => f.type && !allowedTypes.has(f.type.toLowerCase())
                      );
                      if (unsupported) {
                        setError("Lejohen vetëm imazhe JPG, PNG, WEBP ose GIF.");
                        e.target.value = "";
                        setReportImages([]);
                        return;
                      }
                      const oversized = files.find((f) => f.size > 2 * 1024 * 1024);
                      if (oversized) {
                        setError("Secila foto duhet të jetë më e vogël se 2MB.");
                        e.target.value = "";
                        setReportImages([]);
                        return;
                      }
                      Promise.all(
                        files.map(
                          (file) =>
                            new Promise<string>((resolve, reject) => {
                              const reader = new FileReader();
                              reader.onload = () => resolve(String(reader.result || ""));
                              reader.onerror = () => reject(new Error("read"));
                              reader.readAsDataURL(file);
                            })
                        )
                      )
                        .then((imgs) => setReportImages(imgs.filter(Boolean)))
                        .catch(() => setError("Nuk u lexua dot fotoja. Provoni përsëri."));
                    }}
                    className="mt-3 block w-full text-xs text-charcoal file:mr-3 file:min-h-[40px] file:rounded-sm file:border file:border-stone-line file:bg-white file:px-3 file:py-2 file:text-xs file:font-semibold file:text-charcoal"
                  />
                  {reportImages.length > 0 && (
                    <div className="mt-3 space-y-2">
                      <p className="text-[11px] text-concrete">
                        {reportImages.length} foto të zgjedhura për raport.
                      </p>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {reportImages.map((src, idx) => (
                          <div
                            key={idx}
                            className="relative aspect-[4/3] overflow-hidden rounded-sm border border-stone-line bg-white"
                          >
                            <Image
                              src={src}
                              alt={`Foto e zgjedhur ${idx + 1}`}
                              fill
                              unoptimized
                              className="object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex min-h-[48px] w-full items-center justify-center rounded-sm bg-brick px-6 text-sm font-semibold text-white hover:bg-brick-hover disabled:opacity-65 sm:w-auto"
                >
                  {busy ? "Duke dërguar..." : "Dërgo raportin"}
                </button>
              </form>

              {updates.length > 0 && (
                <div className="mt-6 border-t border-stone-line pt-4">
                  <h3 className="text-xs font-semibold text-concrete uppercase">
                    Raportet e fundit
                  </h3>
                  <ul className="mt-3 space-y-2.5 text-sm">
                    {updates.slice(0, 5).map((u) => (
                      <li
                        key={u.id}
                        className="border-b border-stone-line pb-3 last:border-b-0"
                      >
                        <span className="text-xs font-semibold text-brick uppercase">
                          {u.type}
                        </span>
                        <p className="mt-0.5 text-charcoal">{u.content}</p>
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
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
