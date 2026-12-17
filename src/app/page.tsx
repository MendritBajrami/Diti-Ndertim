import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { getSiteConfig } from "@/config/site";
import { getActiveServices, getServiceTitleMap } from "@/lib/site-data";
import { getPublishedProjects } from "@/lib/projects";
import { ArchitecturalFrame } from "@/components/ArchitecturalFrame";

export const dynamic = "force-dynamic";

const WORK_STEPS = [
  {
    step: "01",
    title: "Kërkesa dhe informatat bazë",
    description:
      "Na dërgoni llojin e punës, lokacionin dhe një përshkrim të shkurtër përmes formularit ose telefonit.",
  },
  {
    step: "02",
    title: "Shikimi dhe matjet në terren",
    description:
      "Sipas nevojës, caktohet vizita në objekt për të parë gjendjen ekzistuese dhe për të bërë matjet e sakta.",
  },
  {
    step: "03",
    title: "Vlerësimi dhe plani i punimeve",
    description:
      "Pas analizimit të kërkesave, përgatitet vlerësimi dhe plani i qartë mbi bazën e sasisë së punës dhe materialeve të nevojshme.",
  },
  {
    step: "04",
    title: "Realizimi dhe dorëzimi",
    description:
      "Punimet kryhen me radhë të organizuar, komunikim të vazhdueshëm dhe kontroll para dorëzimit të objektit.",
  },
];

export default async function HomePage() {
  const site = getSiteConfig();
  const [recentProjects, servicesList, serviceTitleMap] = await Promise.all([
    getPublishedProjects(3),
    getActiveServices(),
    getServiceTitleMap(),
  ]);

  return (
    <>
      {/* Hero Section */}
      <section className="border-b border-stone-line">
        <div className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold tracking-[0.14em] text-brick uppercase">
                Ndërtimtari &amp; Renovime · Përgjegjës: {site.ownerName}
              </p>
              <h1 className="mt-4 font-[family-name:var(--font-manrope)] text-3xl font-bold tracking-tight text-charcoal sm:text-4xl lg:text-5xl lg:leading-[1.12]">
                Punime ndërtimore të sakta, nga struktura deri te finitura.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-concrete sm:text-lg">
                Diti Ndërtim realizon zidim dhe muraturë, fasadim me izolim
                termik, gletim dhe ngjyrosje, vendosje pllakash, punë
                hidraulike dhe renovime të plota për shtëpi dhe objekte
                banimi.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/kerko-oferte"
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-sm bg-brick px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brick-hover"
                >
                  <span>Kërko projekt</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/projektet"
                  className="inline-flex min-h-[46px] items-center justify-center rounded-sm border border-charcoal bg-transparent px-6 py-3 text-sm font-semibold text-charcoal transition-colors hover:bg-surface"
                >
                  Shiko projektet
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <ArchitecturalFrame />
            </div>
          </div>
        </div>
      </section>

      {/* Services Overview */}
      <section className="border-b border-stone-line py-14 lg:py-20">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-concrete uppercase">
                Shërbimet kryesore
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-manrope)] text-2xl font-bold text-charcoal sm:text-3xl">
                Fushat tona të punës
              </h2>
            </div>
            <Link
              href="/sherbimet"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brick hover:text-brick-hover"
            >
              <span>Të gjitha shërbimet me detaje</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid border-t border-l border-stone-line sm:grid-cols-2 lg:grid-cols-3">
            {servicesList.map((service) => (
              <article
                key={service.slug}
                className="flex flex-col justify-between border-r border-b border-stone-line bg-surface/60 p-6 transition-colors hover:bg-surface sm:p-7"
              >
                <div>
                  <span className="text-xs font-semibold tracking-[0.14em] text-brick uppercase">
                    SHËRBIMI {service.code}
                  </span>
                  <h3 className="mt-2.5 font-[family-name:var(--font-manrope)] text-lg font-bold text-charcoal">
                    {service.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-concrete">
                    {service.shortDescription}
                  </p>
                </div>

                <div className="mt-6 pt-3">
                  <Link
                    href={`/sherbimet#${service.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-charcoal transition-colors hover:text-brick"
                  >
                    <span>Shiko çfarë përfshin</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Real Projects Section */}
      <section className="border-b border-stone-line bg-surface py-14 lg:py-20">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-concrete uppercase">
                Portofoli
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-manrope)] text-2xl font-bold text-charcoal sm:text-3xl">
                Projektet e realizuara
              </h2>
            </div>
            <Link
              href="/projektet"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brick hover:text-brick-hover"
            >
              <span>Shiko galerinë</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {recentProjects.length > 0 ? (
            <div className="mt-10 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {recentProjects.map((project) => {
                const cover = project.images[0];
                return (
                  <article
                    key={project.id}
                    className="group flex flex-col border border-stone-line bg-stone-bg/40"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-stone-line bg-stone-bg">
                      {cover ? (
                        <Image
                          src={cover.url}
                          alt={cover.alt || project.title}
                          fill
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center p-6 text-center text-xs text-concrete">
                          Fotografia e projektit pritet të shtohet
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold tracking-[0.12em] text-concrete uppercase">
                          <span>{serviceTitleMap[project.category] ?? project.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{project.completionYear}</span>
                        </div>
                        <h3 className="mt-2 font-[family-name:var(--font-manrope)] text-lg font-bold text-charcoal">
                          <Link
                            href={`/projektet/${project.slug}`}
                            className="hover:text-brick"
                          >
                            {project.title}
                          </Link>
                        </h3>
                        {project.location && (
                          <p className="mt-1 text-xs text-concrete">
                            Lokacioni: {project.location}
                          </p>
                        )}
                      </div>
                      <div className="mt-4 pt-2">
                        <Link
                          href={`/projektet/${project.slug}`}
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brick hover:text-brick-hover"
                        >
                          <span>Detajet e projektit</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="mt-10 rounded-sm border border-stone-line bg-stone-bg/60 p-8 text-center sm:p-10">
              <p className="text-xs font-semibold tracking-[0.14em] text-concrete uppercase">
                Portofoli në përditësim
              </p>
              <h3 className="mt-2 font-[family-name:var(--font-manrope)] text-lg font-semibold text-charcoal">
                Projektet reale publikohen vetëm me fotografi të konfirmuara
              </h3>
              <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-concrete">
                Aktualisht nuk ka projekte të publikuara me fotografi në galeri.
                Për të mos përdorur imazhe të rreme, këtu shfaqen vetëm punimet
                e shtuara dhe të miratuara nga pronari.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Work Steps */}
      <section className="border-b border-stone-line py-14 lg:py-20">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.14em] text-concrete uppercase">
              Mënyra e punës
            </p>
            <h2 className="mt-2 font-[family-name:var(--font-manrope)] text-2xl font-bold text-charcoal sm:text-3xl">
              Si zhvillohet bashkëpunimi
            </h2>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WORK_STEPS.map((item) => (
              <div
                key={item.step}
                className="border-t-2 border-charcoal bg-surface/60 pt-5 pr-4 pb-6 pl-4 sm:bg-transparent sm:pr-2 sm:pl-0"
              >
                <span className="font-[family-name:var(--font-manrope)] text-sm font-bold text-brick">
                  {item.step}
                </span>
                <h3 className="mt-2 font-[family-name:var(--font-manrope)] text-base font-bold text-charcoal">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-concrete">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="py-14 lg:py-20">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 border border-stone-line bg-surface p-8 sm:p-10 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.14em] text-brick uppercase">
                Kërkesë për projekt
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-manrope)] text-2xl font-bold text-charcoal sm:text-3xl">
                Keni një punë ndërtimore ose renovim në plan?
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-concrete sm:text-base">
                Dërgoni të dhënat bazë të projektit dhe do të kontaktoheni për
                hapat e mëtejshëm dhe vizitën në terren.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href="/kerko-oferte"
                className="inline-flex min-h-[46px] items-center justify-center rounded-sm bg-brick px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brick-hover"
              >
                Kërko projekt
              </Link>
              <Link
                href="/kontakt"
                className="inline-flex min-h-[46px] items-center justify-center rounded-sm border border-stone-line bg-stone-bg px-6 py-3 text-sm font-semibold text-charcoal transition-colors hover:border-charcoal"
              >
                Të dhënat e kontaktit
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
