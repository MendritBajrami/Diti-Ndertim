import type { Metadata } from "next";
import Link from "next/link";
import { getSiteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Njoftimi i privatësisë",
  description:
    "Informata mbi mënyrën e përdorimit, ruajtjes dhe fshirjes së të dhënave të kontaktit të dërguara në Diti Ndërtim.",
  alternates: {
    canonical: "/privatesia",
  },
};

export default function PrivacyPage() {
  const site = getSiteConfig();

  return (
    <div className="mx-auto max-w-[820px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <header className="border-b border-stone-line pb-8">
        <p className="text-xs font-semibold tracking-[0.14em] text-brick uppercase">
          Privatësia · {site.companyName}
        </p>
        <h1 className="mt-3 font-[family-name:var(--font-manrope)] text-3xl font-bold text-charcoal">
          Njoftimi i privatësisë për kërkesat e ofertës
        </h1>
      </header>

      <div className="mt-8 space-y-8 text-base leading-relaxed text-charcoal">
        <section>
          <h2 className="font-[family-name:var(--font-manrope)] text-lg font-bold">
            1. Çfarë të dhënash mbledhim
          </h2>
          <p className="mt-2 text-concrete">
            Kur plotësoni formularin &ldquo;Kërko projekt&rdquo;, ne ruajmë
            vetëm të dhënat që ju vendosni vetë: emrin, numrin e telefonit,
            emailin opsional, qytetin ose lokacionin e objektit, llojin e
            shërbimit, sipërfaqen opsionale dhe përshkrimin e punës.
          </p>
        </section>

        <section>
          <h2 className="font-[family-name:var(--font-manrope)] text-lg font-bold">
            2. Qëllimi i përdorimit
          </h2>
          <p className="mt-2 text-concrete">
            Të dhënat tuaja përdoren për t&apos;ju kontaktuar dhe për të
            vlerësuar e planifikuar punimet ndërtimore. Nëse jepni email,
            përdoret për konfirmimin e kërkesës. Nuk dërgojmë mesazhe
            promocionale ose nuk krijojmë lista marketingu. Emaili përpunohet
            përmes shërbimit të postës elektronike që dërgon njoftimet.
          </p>
        </section>

        <section>
          <h2 className="font-[family-name:var(--font-manrope)] text-lg font-bold">
            3. Ruajtja dhe fshirja e kërkesave të vjetra
          </h2>
          <p className="mt-2 text-concrete">
            Kërkesat ruhen në databazën e sigurt të sistemit dhe janë të
            qasshme vetëm për përgjegjësin e kompanisë ({site.ownerName})
            përmes panelit privat të administrimit. Kërkesat e përfunduara ose
            të vjetra fshihen rregullisht nga paneli i administrimit, ose
            menjëherë pas kërkesës suaj me telefon apo email.
          </p>
        </section>

        <section>
          <h2 className="font-[family-name:var(--font-manrope)] text-lg font-bold">
            4. Kërkesa për fshirje ose korrigjim
          </h2>
          <p className="mt-2 text-concrete">
            Nëse dëshironi të korrigjoni ose të fshini një kërkesë të dërguar
            më parë, mund të na kontaktoni përmes{" "}
            <Link
              href="/kontakt"
              className="font-medium text-brick underline underline-offset-4"
            >
              faqes së kontaktit
            </Link>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
