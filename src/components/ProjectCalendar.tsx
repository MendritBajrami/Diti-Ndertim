"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface CalendarPeriod {
  id: number;
  startDate: string;
  endDate: string;
}

const MONTHS = ["Janar", "Shkurt", "Mars", "Prill", "Maj", "Qershor", "Korrik", "Gusht", "Shtator", "Tetor", "Nëntor", "Dhjetor"];
const WEEKDAYS = ["Hë", "Ma", "Më", "En", "Pr", "Sh", "Di"];
const dateKey = (date: Date) => `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;

export function ProjectCalendar({ entries, audience = "public" }: { entries: CalendarPeriod[]; audience?: "public" | "manager" | "admin" }) {
  const isStaff = audience !== "public";
  const today = new Date();
  const todayKey = dateKey(new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())));
  const [month, setMonth] = useState(() => new Date(Date.UTC(today.getFullYear(), today.getMonth(), 1)));
  const days = useMemo(() => {
    const firstDay = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), 1));
    const offset = (firstDay.getUTCDay() + 6) % 7;
    const count = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate();
    return Array.from({ length: Math.ceil((offset + count) / 7) * 7 }, (_, index) => {
      const day = index - offset + 1;
      return day < 1 || day > count ? null : new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), day));
    });
  }, [month]);
  const monthPeriodCounts = useMemo(() => {
    const totalDays = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate();
    let busyDays = 0;
    for (let day = 1; day <= totalDays; day += 1) {
      const key = dateKey(new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), day)));
      if (entries.some((entry) => entry.startDate <= key && entry.endDate >= key)) busyDays += 1;
    }
    return { busyDays, freeDays: totalDays - busyDays };
  }, [entries, month]);
  const nextAvailable = useMemo(() => {
    if (entries.length === 0) return null;
    for (let offset = 0; offset < 365; offset += 1) {
      const start = new Date(`${todayKey}T00:00:00Z`);
      start.setUTCDate(start.getUTCDate() + offset);
      let free = true;
      for (let day = 0; day < 7 && free; day += 1) {
        const key = dateKey(new Date(start.getTime() + day * 86_400_000));
        if (entries.some((entry) => entry.startDate <= key && entry.endDate >= key)) free = false;
      }
      if (free) return start;
    }
    return null;
  }, [entries, todayKey]);

  return (
    <section className="grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(260px,0.8fr)]">
      <div className="border border-stone-line bg-white p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-[family-name:var(--font-manrope)] text-xl font-bold text-charcoal">{MONTHS[month.getUTCMonth()]} {month.getUTCFullYear()}</h2>
          <div className="flex gap-2">
            <button aria-label="Muaji paraprak" onClick={() => setMonth((current) => new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() - 1, 1)))} className="inline-flex h-10 w-10 items-center justify-center border border-stone-line text-charcoal hover:bg-stone-bg"><ChevronLeft className="h-4 w-4" /></button>
            <button aria-label="Muaji vijues" onClick={() => setMonth((current) => new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() + 1, 1)))} className="inline-flex h-10 w-10 items-center justify-center border border-stone-line text-charcoal hover:bg-stone-bg"><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-7 border-l border-t border-stone-line">
          {WEEKDAYS.map((day) => <div key={day} className="border-b border-r border-stone-line bg-stone-bg px-1 py-2 text-center text-xs font-semibold text-concrete">{day}</div>)}
          {days.map((day, index) => {
            const key = day ? dateKey(day) : "";
            const busy = Boolean(day && entries.some((entry) => entry.startDate <= key && entry.endDate >= key));
            const isToday = key === todayKey;
            return <div key={index} aria-label={day ? `${day.getUTCDate()} ${busy ? "e zënë" : "e lirë"}` : undefined} className={`min-h-14 border-b border-r border-stone-line p-1.5 sm:min-h-20 sm:p-2 ${day ? "bg-white" : "bg-stone-bg/50"} ${busy ? "bg-brick/10" : ""}`}>
              {day && <><span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs ${isToday ? "bg-charcoal font-bold text-white" : "text-charcoal"}`}>{day.getUTCDate()}</span>{busy && <span className="mt-1 block truncate text-[10px] font-semibold text-brick sm:text-xs">E zënë</span>}</>}
            </div>;
          })}
        </div>
        <div className="mt-4 flex flex-wrap gap-4 text-xs text-concrete">{entries.length > 0 && <span className="inline-flex items-center gap-2"><i className="h-3 w-3 bg-white ring-1 ring-stone-line" /> E lirë</span>}<span className="inline-flex items-center gap-2"><i className="h-3 w-3 bg-brick/20" />{entries.length > 0 ? " E zënë me projekt" : " Periudhat e zëna shfaqen këtu"}</span></div>
      </div>
      <aside className="border border-stone-line bg-surface p-6 sm:p-7">
        <p className="text-xs font-semibold tracking-[0.14em] text-brick uppercase">{isStaff ? "Planifikimi i ekipeve" : "Planifikimi i punës"}</p>
        <h2 className="mt-3 font-[family-name:var(--font-manrope)] text-xl font-bold text-charcoal">{isStaff ? "Disponueshmëria e ekipeve" : "Kur mund të fillojë projekti juaj?"}</h2>
        <p className="mt-3 text-sm leading-relaxed text-concrete">{isStaff
          ? entries.length > 0
            ? "Periudhat e shënuara janë të rezervuara për projektet e planifikuara. Përditësoni kalendarin më poshtë për të mbajtur të saktë planifikimin e ekipeve."
            : "Nuk ka periudha projektesh të regjistruara ende. Shtoni periudhat e planifikuara në formularin më poshtë."
          : entries.length > 0
            ? "Datat e shënuara tregojnë periudhat kur ekipi është i angazhuar me projekte. Afati përfundimtar konfirmohet pasi të shqyrtojmë kërkesën dhe punën në terren."
            : "Datat e disponueshmërisë nuk janë publikuar ende. Dërgoni kërkesën ose na kontaktoni për ta konfirmuar afatin."}</p>
        <div className="mt-6 border-t border-stone-line pt-5">
          <p className="text-xs text-concrete">{isStaff ? "Periudha e parë e lirë (7 ditë radhazi)" : "Hapësira e parë e lirë (7 ditë radhazi)"}</p>
          <p className="mt-1 text-lg font-bold text-charcoal">{nextAvailable ? nextAvailable.toLocaleDateString("sq-AL", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : isStaff ? "Pa të dhëna" : "Na kontaktoni për afatin"}</p>
        </div>
        {isStaff ? (
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-stone-line pt-5">
            <div className="bg-white p-3"><p className="text-xs leading-snug text-concrete">Periudhat e zëna <span className="block text-[10px]">(ditë në {MONTHS[month.getUTCMonth()]})</span></p><p className="mt-1 text-xl font-bold text-charcoal">{monthPeriodCounts.busyDays}</p></div>
            <div className="bg-white p-3"><p className="text-xs leading-snug text-concrete">Periudhat e lira <span className="block text-[10px]">(ditë në {MONTHS[month.getUTCMonth()]})</span></p><p className="mt-1 text-xl font-bold text-charcoal">{monthPeriodCounts.freeDays}</p></div>
          </div>
        ) : (
          <>
            <a href="/kerko-oferte" className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-sm bg-brick px-4 py-2.5 text-sm font-semibold text-white hover:bg-brick-hover">Kërko projekt</a>
            <p className="mt-3 text-xs leading-relaxed text-concrete">Kalendari përditësohet nga ekipi dhe është orientues. Data e fillimit caktohet pas vlerësimit të projektit.</p>
          </>
        )}
      </aside>
    </section>
  );
}
