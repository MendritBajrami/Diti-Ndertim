import type { Metadata } from "next";
import Link from "next/link";
import { Phone, Mail, MapPin, Clock, MessageSquare, ExternalLink } from "lucide-react";
import { getDynamicSiteConfig } from "@/lib/site-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kontakt",
  description:
    "Të dhënat e kontaktit për Diti Ndërtim (Safet Bajrami) dhe lidhja e drejtpërdrejtë për kërkesë projekti.",
  alternates: {
    canonical: "/kontakt",
  },
};

export default async function ContactPage() {
  const site = await getDynamicSiteConfig();
  const { contact } = site;

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <header className="max-w-3xl border-b border-stone-line pb-10">
        <p className="text-xs font-semibold tracking-[0.14em] text-brick uppercase">
          Kontakt · {site.companyName}
        </p>
        <h1 className="mt-3 font-[family-name:var(--font-manrope)] text-3xl font-bold text-charcoal sm:text-4xl">
          Lidhu me ne
        </h1>
        <p className="mt-4 text-base leading-relaxed text-concrete sm:text-lg">
          Për pyetje rreth punimeve ose për të caktuar një vizitë në terren,
          mund të na shkruani përmes formularit të ofertës ose të përdorni
          kanalet e konfirmuara më poshtë.
        </p>
      </header>

      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
          <div className="rounded-sm border border-stone-line bg-surface p-6">
            <div className="flex items-center gap-2.5 text-xs font-semibold tracking-[0.12em] text-concrete uppercase">
              <Phone className="h-4 w-4 text-brick" aria-hidden="true" />
              <span>Telefoni</span>
            </div>
            <div className="mt-3">
              {contact.phoneHref && contact.phone ? (
                <a
                  href={contact.phoneHref}
                  className="text-lg font-bold text-charcoal underline decoration-stone-line underline-offset-4 hover:text-brick"
                >
                  {contact.phone}
                </a>
              ) : (
                <p className="text-sm text-concrete">
                  [Numri i telefonit — për t&apos;u plotësuar dhe konfirmuar]
                </p>
              )}
            </div>
          </div>

          <div className="rounded-sm border border-stone-line bg-surface p-6">
            <div className="flex items-center gap-2.5 text-xs font-semibold tracking-[0.12em] text-concrete uppercase">
              <MessageSquare className="h-4 w-4 text-brick" aria-hidden="true" />
              <span>WhatsApp</span>
            </div>
            <div className="mt-3">
              {contact.whatsappHref ? (
                <a
                  href={contact.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-lg font-bold text-charcoal underline decoration-stone-line underline-offset-4 hover:text-brick"
                >
                  <span>Shkruaj në WhatsApp</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              ) : (
                <p className="text-sm text-concrete">
                  [Numri i WhatsApp — për t&apos;u plotësuar dhe konfirmuar]
                </p>
              )}
            </div>
          </div>

          <div className="rounded-sm border border-stone-line bg-surface p-6">
            <div className="flex items-center gap-2.5 text-xs font-semibold tracking-[0.12em] text-concrete uppercase">
              <Mail className="h-4 w-4 text-brick" aria-hidden="true" />
              <span>Email</span>
            </div>
            <div className="mt-3">
              {contact.emailHref && contact.email ? (
                <a
                  href={contact.emailHref}
                  className="text-base font-bold break-all text-charcoal underline decoration-stone-line underline-offset-4 hover:text-brick"
                >
                  {contact.email}
                </a>
              ) : (
                <p className="text-sm text-concrete">
                  [Emaili i kompanisë — për t&apos;u plotësuar dhe konfirmuar]
                </p>
              )}
            </div>
          </div>

          <div className="rounded-sm border border-stone-line bg-surface p-6">
            <div className="flex items-center gap-2.5 text-xs font-semibold tracking-[0.12em] text-concrete uppercase">
              <Clock className="h-4 w-4 text-brick" aria-hidden="true" />
              <span>Orari i punës</span>
            </div>
            <div className="mt-3">
              {contact.hours ? (
                <p className="text-base font-semibold text-charcoal">
                  {contact.hours}
                </p>
              ) : (
                <p className="text-sm text-concrete">
                  [Orari i punës — për t&apos;u konfirmuar]
                </p>
              )}
            </div>
          </div>

          <div className="rounded-sm border border-stone-line bg-surface p-6 sm:col-span-2">
            <div className="flex items-center gap-2.5 text-xs font-semibold tracking-[0.12em] text-concrete uppercase">
              <MapPin className="h-4 w-4 text-brick" aria-hidden="true" />
              <span>Lokacioni dhe zonat e shërbimit</span>
            </div>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-concrete">Lokacioni</p>
                <p className="mt-1 text-sm font-medium text-charcoal">
                  {contact.location ?? "[Lokacioni — për t'u konfirmuar]"}
                </p>
                {contact.mapsUrl && (
                  <a
                    href={contact.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-brick hover:text-brick-hover"
                  >
                    <span>Hap lokacionin në Google Maps</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
              <div>
                <p className="text-xs text-concrete">Zonat e shërbimit</p>
                <p className="mt-1 text-sm font-medium text-charcoal">
                  {contact.serviceAreas ??
                    "[Zonat e shërbimit — për t'u konfirmuar]"}
                </p>
              </div>
            </div>
          </div>
        </div>

        <aside className="lg:col-span-4">
          <div className="rounded-sm border border-stone-line bg-surface p-6 sm:p-7">
            <p className="text-xs font-semibold tracking-[0.14em] text-brick uppercase">
              Formulari online
            </p>
            <h2 className="mt-2 font-[family-name:var(--font-manrope)] text-xl font-bold text-charcoal">
              Kërko projekt me shkrim
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-concrete">
              Plotësoni të dhënat bazë për punën tuaj dhe kërkesa ruhet
              menjëherë për shqyrtim nga {site.ownerName}.
            </p>
            <Link
              href="/kerko-oferte"
              className="mt-6 inline-flex min-h-[44px] w-full items-center justify-center rounded-sm bg-brick px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brick-hover"
            >
              Hap formularin: Kërko projekt
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
