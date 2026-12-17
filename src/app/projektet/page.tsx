import type { Metadata } from "next";
import { getPublishedProjects } from "@/lib/projects";
import { getActiveServices } from "@/lib/site-data";
import { ProjectsGallery } from "@/components/ProjectsGallery";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Projektet e realizuara",
  description:
    "Galeria e projekteve të realizuara nga Diti Ndërtim në muraturë, fasadim, izolim, finitura, pllaka, hidraulikë dhe renovime.",
  alternates: {
    canonical: "/projektet",
  },
};

export default async function ProjectsPage() {
  const [publishedProjects, servicesList] = await Promise.all([
    getPublishedProjects(),
    getActiveServices(),
  ]);

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <header className="max-w-3xl border-b border-stone-line pb-10">
        <p className="text-xs font-semibold tracking-[0.14em] text-brick uppercase">
          Portofoli · Diti Ndërtim
        </p>
        <h1 className="mt-3 font-[family-name:var(--font-manrope)] text-3xl font-bold text-charcoal sm:text-4xl">
          Projektet
        </h1>
        <p className="mt-4 text-base leading-relaxed text-concrete sm:text-lg">
          Punime të përzgjedhura dhe të dokumentuara sipas kategorive të
          shërbimit, vitit të përfundimit dhe lokacionit të miratuar.
        </p>
      </header>

      <ProjectsGallery projects={publishedProjects} services={servicesList} />
    </div>
  );
}
