"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { type ServiceItem } from "@/config/site";
import type { Project } from "@/db/schema";

interface ProjectsGalleryProps {
  projects: Project[];
  services: ServiceItem[];
}

export function ProjectsGallery({ projects, services }: ProjectsGalleryProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");

  const serviceTitleMap = Object.fromEntries(
    services.map((s) => [s.slug, s.title])
  );

  const availableCategories = Array.from(
    new Set(projects.map((p) => p.category))
  );

  const filtered =
    selectedCategory === "ALL"
      ? projects
      : projects.filter((p) => p.category === selectedCategory);

  if (projects.length === 0) {
    return (
      <div className="mt-10 rounded-sm border border-stone-line bg-surface p-8 text-center sm:p-12">
        <p className="text-xs font-semibold tracking-[0.14em] text-concrete uppercase">
          Galeria e projekteve
        </p>
        <h2 className="mt-2 font-[family-name:var(--font-manrope)] text-xl font-bold text-charcoal">
          Nuk ka ende projekte të publikuara
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-concrete">
          Për të ruajtur vërtetësinë e punimeve tona, këtu publikohen vetëm
          projektet reale të Diti Ndërtim pasi të shtohen fotografitë dhe
          të dhënat e miratuara nga pronari.
        </p>
        <div className="mt-6">
          <Link
            href="/kerko-oferte"
            className="inline-flex min-h-[44px] items-center justify-center rounded-sm bg-brick px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brick-hover"
          >
            Kërko projekt për punën tuaj
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-10">
      {availableCategories.length > 1 && (
        <div
          role="group"
          aria-label="Filtro projektet sipas shërbimit"
          className="mb-8 flex flex-wrap gap-2"
        >
          <button
            type="button"
            onClick={() => setSelectedCategory("ALL")}
            aria-pressed={selectedCategory === "ALL"}
            className={`min-h-[40px] rounded-sm border px-4 py-2 text-xs font-semibold tracking-[0.06em] uppercase transition-colors ${
              selectedCategory === "ALL"
                ? "border-charcoal bg-charcoal text-white"
                : "border-stone-line bg-surface text-charcoal hover:border-charcoal"
            }`}
          >
            Të gjitha ({projects.length})
          </button>

          {services.filter((s) => availableCategories.includes(s.slug)).map(
            (service) => (
              <button
                key={service.slug}
                type="button"
                onClick={() => setSelectedCategory(service.slug)}
                aria-pressed={selectedCategory === service.slug}
                className={`min-h-[40px] rounded-sm border px-4 py-2 text-xs font-semibold tracking-[0.06em] uppercase transition-colors ${
                  selectedCategory === service.slug
                    ? "border-charcoal bg-charcoal text-white"
                    : "border-stone-line bg-surface text-charcoal hover:border-charcoal"
                }`}
              >
                {service.title}
              </button>
            )
          )}
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="rounded-sm border border-stone-line bg-surface p-6 text-sm text-concrete">
          Nuk ka projekte të publikuara në këtë kategori.
        </p>
      ) : (
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project) => {
            const cover = project.images[0];
            return (
              <article
                key={project.id}
                className="flex flex-col border border-stone-line bg-surface"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-stone-line bg-stone-bg">
                  {cover ? (
                    <>
                      <Image
                        src={cover.url}
                        alt={cover.alt || project.title}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        className="object-cover"
                      />
                      {cover.isIllustration && (
                        <span className="absolute top-3 left-3 rounded-sm bg-charcoal/90 px-2.5 py-1 text-[10px] font-semibold tracking-[0.1em] text-white uppercase">
                          Ilustrim
                        </span>
                      )}
                    </>
                  ) : (
                    <div className="flex h-full items-center justify-center p-6 text-center text-xs text-concrete">
                      Pa fotografi të ngarkuar
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold tracking-[0.12em] text-concrete uppercase">
                      <span>{serviceTitleMap[project.category] ?? project.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.completionYear}</span>
                    </div>
                    <h2 className="mt-2 font-[family-name:var(--font-manrope)] text-lg font-bold text-charcoal">
                      <Link
                        href={`/projektet/${project.slug}`}
                        className="hover:text-brick"
                      >
                        {project.title}
                      </Link>
                    </h2>
                    {project.location && (
                      <p className="mt-1 text-xs text-concrete">
                        Lokacioni: {project.location}
                      </p>
                    )}
                    <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-concrete">
                      {project.description}
                    </p>
                  </div>

                  <div className="mt-5 border-t border-stone-line pt-4">
                    <Link
                      href={`/projektet/${project.slug}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-brick hover:text-brick-hover"
                    >
                      <span>Shiko projektin</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
