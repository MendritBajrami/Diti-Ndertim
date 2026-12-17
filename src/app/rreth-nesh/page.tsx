import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getActiveServices, getDynamicSiteConfig } from "@/lib/site-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Rreth nesh",
  description:
    "Prezantimi i Diti Ndërtim nën përgjegjësinë e Safet Bajramit: fushat e punës, organizimi në terren dhe mënyra e bashkëpunimit me klientët.",
  alternates: {
    canonical: "/rreth-nesh",
  },
};

export default async function AboutPage() {
  const [site, servicesList] = await Promise.all([
    getDynamicSiteConfig(),
    getActiveServices(),
  ]);

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <header className="max-w-3xl border-b border-stone-line pb-10">
        <p className="text-xs font-semibold tracking-[0.14em] text-brick uppercase">
          Rreth nesh · {site.companyName}
        </p>
        <h1 className="mt-3 font-[family-name:var(--font-manrope)] text-3xl font-bold text-charcoal sm:text-4xl">
          Punë ndërtimore me përgjegjësi të drejtpërdrejtë
        </h1>
        <p className="mt-4 text-base leading-relaxed text-concrete sm:text-lg">
          {site.companyName} operon nën përgjegjësinë e{" "}
          <strong className="font-semibold text-charcoal">
            {site.ownerName}
          </strong>
          , duke u fokusuar në realizimin e punimeve ndërtimore dhe renovimeve
          për objekte banimi dhe hapësira të brendshme e të jashtme.
        </p>
      </header>

      <div className="mt-12 grid gap-10 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-7">
          <section>
            <h2 className="font-[family-name:var(--font-manrope)] text-xl font-bold text-charcoal">
              Si i qasemi çdo objekti
            </h2>
            <p className="mt-3 text-base leading-relaxed text-concrete">
              Çdo punë fillon me dëgjimin e kërkesës së klientit dhe shikimin
              e gjendjes reale në terren. Para se të merret vendimi për
              realizim, sqarohen hapat teknikë, materialet e nevojshme dhe
              radha e punimeve, në mënyrë që të shmangen keqkuptimet gjatë
              ekzekutimit.
            </p>
          </section>

          <section className="border-t border-stone-line pt-8">
            <h2 className="font-[family-name:var(--font-manrope)] text-xl font-bold text-charcoal">
              Çfarë mbulojmë në praktikë
            </h2>
            <p className="mt-3 text-base leading-relaxed text-concrete">
              Puna jonë përfshin si fazat strukturore ashtu edhe finiturat:
              nga zidimi dhe muratura, izolimi termik dhe fasadimi, te
              instalimet hidraulike, shtrimi i pllakave, gletimi, ngjyrosja dhe
              renovimet e plota të koordinuara.
            </p>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {servicesList.map((service) => (
                <li
                  key={service.slug}
                  className="border border-stone-line bg-surface px-4 py-3 text-sm font-medium text-charcoal"
                >
                  <span className="mr-2 text-xs font-semibold text-brick">
                    {service.code}
                  </span>
                  {service.title}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="lg:col-span-5">
          <div className="rounded-sm border border-stone-line bg-surface p-6 sm:p-8">
            <p className="text-xs font-semibold tracking-[0.14em] text-concrete uppercase">
              Të dhëna të kompanisë
            </p>
            <dl className="mt-5 space-y-4 text-sm">
              <div className="border-b border-stone-line pb-3">
                <dt className="text-xs text-concrete">Emri i biznesit</dt>
                <dd className="mt-1 font-semibold text-charcoal">
                  {site.companyName}
                </dd>
              </div>
              <div className="border-b border-stone-line pb-3">
                <dt className="text-xs text-concrete">Përgjegjësi</dt>
                <dd className="mt-1 font-semibold text-charcoal">
                  {site.ownerName}
                </dd>
              </div>
              <div className="border-b border-stone-line pb-3">
                <dt className="text-xs text-concrete">Zonat e shërbimit</dt>
                <dd className="mt-1 font-medium text-charcoal">
                  {site.contact.serviceAreas ?? (
                    <span className="font-normal text-concrete">
                      [Për t&apos;u konfirmuar nga pronari]
                    </span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-concrete">Lokacioni</dt>
                <dd className="mt-1 font-medium text-charcoal">
                  {site.contact.location ?? (
                    <span className="font-normal text-concrete">
                      [Për t&apos;u konfirmuar nga pronari]
                    </span>
                  )}
                </dd>
              </div>
            </dl>

            <div className="mt-7">
              <Link
                href="/kerko-oferte"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-sm bg-brick px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brick-hover"
              >
                <span>Kërko projekt</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
