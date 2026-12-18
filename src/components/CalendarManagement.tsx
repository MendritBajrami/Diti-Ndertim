"use client";

import { useState } from "react";
import { ProjectCalendar, type CalendarPeriod } from "@/components/ProjectCalendar";

type CalendarAction = "ADD" | "UPDATE" | "REMOVE";
type CalendarRequest = {
  id: number;
  entryId: number | null;
  startDate: string | null;
  endDate: string | null;
  action: CalendarAction;
  status: "PENDING" | "APPROVED" | "REJECTED";
  managerName?: string;
  createdAt: Date | string;
};

interface CalendarManagementProps {
  mode: "manager" | "admin";
  initialEntries: CalendarPeriod[];
  initialRequests: CalendarRequest[];
}

const displayDate = (value: string | null) => value ? new Date(`${value}T12:00:00`).toLocaleDateString("sq-AL", { day: "numeric", month: "long", year: "numeric" }) : "—";

export function CalendarManagement({ mode, initialEntries, initialRequests }: CalendarManagementProps) {
  const [entries, setEntries] = useState(initialEntries);
  const [requests, setRequests] = useState(initialRequests);
  const [action, setAction] = useState<CalendarAction>("ADD");
  const [entryId, setEntryId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const selectedEntry = entries.find((entry) => entry.id === Number(entryId));
  function selectEntry(id: string) {
    setEntryId(id);
    const selected = entries.find((entry) => entry.id === Number(id));
    if (selected) {
      setStartDate(selected.startDate);
      setEndDate(selected.endDate);
    }
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    try {
      let response: Response;
      if (mode === "manager") {
        response = await fetch("/api/manager/calendar/requests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, ...(action === "ADD" ? {} : { entryId: Number(entryId) }), ...(action === "REMOVE" ? {} : { startDate, endDate }) }) });
      } else if (action === "ADD") {
        response = await fetch("/api/admin/calendar/entries", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ startDate, endDate }) });
      } else if (action === "UPDATE") {
        response = await fetch("/api/admin/calendar/entries", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: Number(entryId), startDate, endDate }) });
      } else {
        response = await fetch("/api/admin/calendar/entries", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: Number(entryId) }) });
      }
      const data = await response.json().catch(() => null) as { error?: string; entry?: CalendarPeriod; request?: CalendarRequest } | null;
      if (!response.ok) throw new Error(data?.error ?? "Ndryshimi nuk u ruajt.");
      if (mode === "manager" && data?.request) setRequests((current) => [data.request!, ...current]);
      if (mode === "admin" && data?.entry) setEntries((current) => action === "ADD" ? [...current, data.entry!].sort((a,b) => a.startDate.localeCompare(b.startDate)) : current.map((entry) => entry.id === data.entry!.id ? data.entry! : entry));
      if (mode === "admin" && action === "REMOVE") setEntries((current) => current.filter((entry) => entry.id !== Number(entryId)));
      setMessage(mode === "manager" ? "Kërkesa u dërgua te superadmini për miratim." : "Kalendari u përditësua.");
      if (action === "ADD") { setStartDate(""); setEndDate(""); }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Ndryshimi nuk u ruajt.");
    } finally { setBusy(false); }
  }

  async function reviewRequest(id: number, status: "APPROVED" | "REJECTED") {
    setError(""); setMessage("");
    const response = await fetch(`/api/admin/calendar/requests/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    const data = await response.json().catch(() => null) as { error?: string; entry?: CalendarPeriod | null } | null;
    if (!response.ok) { setError(data?.error ?? "Kërkesa nuk u shqyrtua."); return; }
    setRequests((current) => current.map((request) => request.id === id ? { ...request, status } : request));
    if (status === "APPROVED") {
      const approved = requests.find((request) => request.id === id);
      if (approved?.action === "ADD" && data?.entry) setEntries((current) => [...current, data.entry!]);
      if (approved?.action === "UPDATE" && approved.entryId && data?.entry) setEntries((current) => current.map((entry) => entry.id === approved.entryId ? data.entry! : entry));
      if (approved?.action === "REMOVE" && approved.entryId) setEntries((current) => current.filter((entry) => entry.id !== approved.entryId));
    }
  }

  const pending = requests.filter((request) => request.status === "PENDING");
  const recent = requests.slice(0, mode === "admin" ? 10 : 6);
  return <div className="space-y-8">
    <ProjectCalendar entries={entries} audience={mode} pendingCount={pending.length} />
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
      <form id="calendar-management" onSubmit={save} className="space-y-4 border border-stone-line bg-white p-5 sm:p-6">
        <div><p className="text-xs font-semibold tracking-[0.14em] text-brick uppercase">{mode === "admin" ? "Administrimi i kalendarit" : "Kërkesë për superadminin"}</p><h2 className="mt-2 font-[family-name:var(--font-manrope)] text-lg font-bold text-charcoal">{mode === "admin" ? "Menaxho periudhat e projekteve" : "Kërko ndryshim të kalendarit"}</h2></div>
        <label className="block text-sm font-medium text-charcoal">Veprimi<select value={action} onChange={(event) => setAction(event.target.value as CalendarAction)} className="mt-1.5 min-h-11 w-full border border-stone-line bg-white px-3 text-sm"><option value="ADD">Shto periudhë të zënë</option><option value="UPDATE">Ndrysho periudhë ekzistuese</option><option value="REMOVE">Hiq periudhë</option></select></label>
        {action !== "ADD" && <label className="block text-sm font-medium text-charcoal">Periudha<select required value={entryId} onChange={(event) => selectEntry(event.target.value)} className="mt-1.5 min-h-11 w-full border border-stone-line bg-white px-3 text-sm"><option value="">Zgjidh periudhën</option>{entries.map((entry) => <option key={entry.id} value={entry.id}>{displayDate(entry.startDate)} – {displayDate(entry.endDate)}</option>)}</select></label>}
        {action !== "REMOVE" && <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-medium text-charcoal">Nga data<input required type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} className="mt-1.5 min-h-11 w-full border border-stone-line bg-white px-3 text-sm" /></label><label className="block text-sm font-medium text-charcoal">Deri më<input required min={startDate || undefined} type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} className="mt-1.5 min-h-11 w-full border border-stone-line bg-white px-3 text-sm" /></label></div>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}{message && <p role="status" className="text-sm text-green-800">{message}</p>}
        <button disabled={busy || (action !== "ADD" && !selectedEntry)} className="min-h-11 w-full rounded-sm bg-brick px-4 text-sm font-semibold text-white hover:bg-brick-hover disabled:opacity-50">{busy ? "Duke ruajtur…" : mode === "manager" ? "Dërgo kërkesën për miratim" : action === "ADD" ? "Shto periudhën në kalendar" : action === "UPDATE" ? "Ruaj ndryshimet" : "Hiq periudhën nga kalendari"}</button>
        {mode === "manager" && <p className="text-xs leading-relaxed text-concrete">Ndryshimi shfaqet në kalendarin publik vetëm pasi të miratohet nga superadmini.</p>}
      </form>
      <section className="border border-stone-line bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold tracking-[0.14em] text-concrete uppercase">{mode === "admin" ? "Shqyrtimi" : "Historiku"}</p><h2 className="mt-2 font-[family-name:var(--font-manrope)] text-lg font-bold text-charcoal">{mode === "admin" ? `Kërkesat në pritje (${pending.length})` : "Kërkesat e kalendarit"}</h2></div></div>
        {recent.length === 0 ? <p className="mt-5 text-sm text-concrete">Nuk ka kërkesa për kalendarin.</p> : <ul className="mt-4 divide-y divide-stone-line">{recent.map((request) => <li key={request.id} className="py-4 first:pt-0"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-semibold text-charcoal">{request.action === "ADD" ? "Shtim" : request.action === "UPDATE" ? "Ndryshim" : "Heqje"} · {request.managerName ?? "Kërkesa juaj"}</span><span className={`text-xs font-semibold ${request.status === "PENDING" ? "text-amber-700" : request.status === "APPROVED" ? "text-green-700" : "text-red-700"}`}>{request.status === "PENDING" ? "Në pritje" : request.status === "APPROVED" ? "E miratuar" : "E refuzuar"}</span></div><p className="mt-1 text-xs text-concrete">{displayDate(request.startDate)} – {displayDate(request.endDate)}</p>{mode === "admin" && request.status === "PENDING" && <div className="mt-3 flex gap-2"><button onClick={() => reviewRequest(request.id, "APPROVED")} className="min-h-9 rounded-sm bg-charcoal px-3 text-xs font-semibold text-white">Mirato</button><button onClick={() => reviewRequest(request.id, "REJECTED")} className="min-h-9 border border-stone-line px-3 text-xs font-semibold text-charcoal">Refuzo</button></div>}</li>)}</ul>}
      </section>
    </div>
  </div>;
}
