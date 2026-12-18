"use client";

import { Children, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

export function RequestCategory({
  title,
  children,
  emptyText = "Nuk ka kërkesa në këtë kategori.",
}: {
  title: string;
  children: ReactNode;
  emptyText?: string;
}) {
  const [open, setOpen] = useState(true);
  const [showAll, setShowAll] = useState(false);
  const items = Children.toArray(children);

  return (
    <section className="rounded-sm border border-stone-line bg-surface">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 text-left text-sm font-semibold text-charcoal"
      >
        <span>{title} ({items.length})</span>
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && (
        <div className="space-y-3 border-t border-stone-line p-4">
          {items.length === 0 ? (
            <p className="text-sm text-concrete">{emptyText}</p>
          ) : (
            <>
              {(showAll ? items : items.slice(0, 1)).map((item, index) => (
                <div key={index}>{item}</div>
              ))}
              {items.length > 1 && (
                <button
                  type="button"
                  onClick={() => setShowAll((value) => !value)}
                  className="min-h-[36px] text-xs font-semibold text-brick hover:underline"
                >
                  {showAll ? "Shfaq më pak" : `Shfaq të gjitha (${items.length})`}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
