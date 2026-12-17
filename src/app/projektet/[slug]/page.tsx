import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { getServiceTitleMap } from "@/lib/site-data";
import { getPublishedProjectBySlug } from "@/lib/projects";

export const dynamic = "force-dynamic";

interface ProjectDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProjectDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = await getPublishedProjectBySlug(slug);

  if (!project) {
    return {
      title: "Projekti nuk u gjet",
    };
  }

  return {
    title: project.title,
    description: project.description.slice(0, 155),
    alternates: {
      canonical: `/projektet/${project.slug}`,
    },
  };
}

export default async function ProjectDetailPage({
  params,
}: ProjectDetailPageProps) {
  const { slug } = await params;
  const [project, serviceTitleMap] = await Promise.all([
    getPublishedProjectBySlug(slug),
    getServiceTitleMap(),
  ]);

  if (!project) {
    notFound();
  }

  const serviceTitle = serviceTitleMap[project.category] ?? project.category;

  return (
    <article className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <Link
        href="/projektet"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-concrete hover:text-charcoal"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Kthehu te projektet</span>
      </Link>

      <header className="mt-6 border-b border-stone-line pb-8">
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold tracking-[0.14em] text-brick uppercase">
          <span>PROJEKTI</span>
          <span aria-hidden="true">·</span>
          <span>{serviceTitle}</span>
        </div>
        <h1 className="mt-3 max-w-3xl font-[family-name:var(--font-manrope)] text-3xl font-bold text-charcoal sm:text-4xl">
          {project.title}
        </h1>

        <dl className="mt-6 grid gap-4 border-t border-stone-line pt-6 sm:grid-cols-3">
          <div>
            <dt className="text-[11px] font-semibold tracking-[0.12em] text-concrete uppercase">
              Lloji i punës
            </dt>
            <dd className="mt-1 text-sm font-medium text-charcoal">
              {serviceTitle}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold tracking-[0.12em] text-concrete uppercase">
              Viti i përfundimit
            </dt>
            <dd className="mt-1 text-sm font-medium text-charcoal">
              {project.completionYear}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold tracking-[0.12em] text-concrete uppercase">
              Lokacioni
            </dt>
            <dd className="mt-1 text-sm font-medium text-charcoal">
              {project.location ?? "I papërcaktuar publikisht"}
            </dd>
          </div>
        </dl>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="text-xs font-semibold tracking-[0.14em] text-concrete uppercase">
            Përshkrimi i punimeve
          </h2>
          <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-charcoal">
            {project.description}
          </p>

          <div className="mt-8 rounded-sm border border-stone-line bg-surface p-6">
            <h3 className="font-[family-name:var(--font-manrope)] text-base font-bold text-charcoal">
              Keni një projekt të ngjashëm?
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-concrete">
              Dërgoni kërkesën tuaj për projekt dhe zgjidhni shërbimin
              përkatës.
            </p>
            <Link
              href={`/kerko-oferte?sherbimi=${project.category}`}
              className="mt-4 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-sm bg-brick px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brick-hover"
            >
              <span>Kërko projekt</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-7">
          {project.images.length > 0 ? (
            <div className="grid gap-6">
              {project.images.map((img, index) => (
                <figure
                  key={`${img.url}-${index}`}
                  className="overflow-hidden border border-stone-line bg-surface"
                >
                  <div className="relative aspect-[4/3] w-full bg-stone-bg">
                    <Image
                      src={img.url}
                      alt={img.alt || `${project.title} — foto ${index + 1}`}
                      fill
                      sizes="(max-width: 1024px) 100vw, 60vw"
                      className="object-cover"
                    />
                  </div>
                  {(img.alt || img.isIllustration) && (
                    <figcaption className="flex items-center justify-between gap-4 border-t border-stone-line px-4 py-3 text-xs text-concrete">
                      <span>{img.alt}</span>
                      {img.isIllustration && (
                        <span className="font-semibold text-charcoal uppercase">
                          Imazh ilustrues
                        </span>
                      )}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          ) : (
            <div className="rounded-sm border border-stone-line bg-surface p-8 text-center text-sm text-concrete">
              Nuk ka fotografi të bashkëngjitura për këtë projekt.
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
