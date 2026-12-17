import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { getActiveServices } from "@/lib/site-data";

export const metadata: Metadata = {
  title: "Shërbimet ndërtimore",
  description:
    "Zidim dhe muraturë, fasadim dhe izolim, ngjyrosje dhe gletim, vendosje pllakash, punë hidraulike dhe renovime të plota nga Diti Ndërtim.",
  alternates: {
    canonical: "/sherbimet",
  },
};

export const dynamic = "force-dynamic";

export default async function ServicesPage() {
  const servicesList = await getActiveServices();
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <header className="max-w-3xl border-b border-stone-line pb-10">
        <p className="text-xs font-semibold tracking-[0.14em] text-brick uppercase">
          Shërbimet · Diti Ndërtim
        </p>
        <h1 className="mt-3 font-[family-name:var(--font-manrope)] text-3xl font-bold text-charcoal sm:text-4xl">
          Punimet që realizojmë
        </h1>
        <p className="mt-4 text-base leading-relaxed text-concrete sm:text-lg">
          Më poshtë gjeni fushat kryesore të punës sonë dhe çfarë përfshin
          secili shërbim. Vlerësimi dhe organizimi i punës përcaktohen pas
          shqyrtimit të kërkesës ose vizitës në objekt.
        </p>
      </header>

      <div className="divide-y divide-stone-line">
        {servicesList.map((service) => (
          <section
            key={service.slug}
            id={service.slug}
            className="scroll-mt-24 py-10 lg:py-14"
          >
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <span className="text-xs font-semibold tracking-[0.14em] text-brick uppercase">
                  SHËRBIMI {service.code}
                </span>
                <h2 className="mt-2 font-[family-name:var(--font-manrope)] text-2xl font-bold text-charcoal">
                  {service.title}
                </h2>
                <p className="mt-3 text-base leading-relaxed text-concrete">
                  {service.fullDescription}
                </p>
                <p className="mt-4 text-sm text-charcoal">
                  <span className="font-semibold">E përshtatshme për: </span>
                  <span className="text-concrete">{service.suitableFor}</span>
                </p>

                <div className="mt-6">
                  <Link
                    href={`/kerko-oferte?sherbimi=${service.slug}`}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-sm bg-brick px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brick-hover"
                  >
                    <span>Kërko projekt për këtë shërbim</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="rounded-sm border border-stone-line bg-surface p-6 sm:p-8">
                  <h3 className="text-xs font-semibold tracking-[0.12em] text-charcoal uppercase">
                    Çfarë përfshin puna
                  </h3>
                  <ul className="mt-4 space-y-3">
                    {service.scope.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-3 text-sm leading-relaxed text-charcoal sm:text-base"
                      >
                        <Check
                          className="mt-1 h-4 w-4 shrink-0 text-brick"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
