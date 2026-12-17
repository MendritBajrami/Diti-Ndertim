import type { Metadata } from "next";
import { QuoteForm } from "@/components/QuoteForm";
import { getSiteConfig } from "@/config/site";
import { getActiveServices } from "@/lib/site-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kërko projekt",
  description:
    "Dërgoni kërkesë për projekt ndërtimi ose renovimi te Diti Ndërtim.",
  alternates: {
    canonical: "/kerko-oferte",
  },
};

interface QuotePageProps {
  searchParams: Promise<{ sherbimi?: string }>;
}

export default async function QuotePage({ searchParams }: QuotePageProps) {
  const { sherbimi } = await searchParams;
  const site = getSiteConfig();
  const servicesList = await getActiveServices();

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="text-xs font-semibold tracking-[0.14em] text-brick uppercase">
            Kërko projekt
          </p>
          <h1 className="mt-3 font-[family-name:var(--font-manrope)] text-3xl font-bold text-charcoal sm:text-4xl">
            Na tregoni për projektin tuaj
          </h1>
          <p className="mt-4 text-base leading-relaxed text-concrete">
            Plotësoni të dhënat bazë në formular. Kërkesa shqyrtohet nga{" "}
            <strong className="font-semibold text-charcoal">
              {site.ownerName}
            </strong>{" "}
            për të organizuar komunikimin ose shikimin në terren.
          </p>

          <div className="mt-8 border-t border-stone-line pt-6 text-sm text-concrete">
            <h2 className="text-xs font-semibold tracking-[0.12em] text-charcoal uppercase">
              Çfarë ndihmon të shkruani
            </h2>
            <ul className="mt-3 space-y-2">
              <li>• Llojin e objektit (shtëpi, banesë, lokal ose oborr).</li>
              <li>• Qytetin ose zonën ku ndodhet objekti.</li>
              <li>• Sipërfaqen e përafërt nëse e dini.</li>
              <li>• Nëse objekti është ndërtim i ri apo renovim.</li>
            </ul>
          </div>
        </div>

        <div className="lg:col-span-7">
          <QuoteForm defaultService={sherbimi} services={servicesList} />
        </div>
      </div>
    </div>
  );
}
