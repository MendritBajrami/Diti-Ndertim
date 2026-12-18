import Link from "next/link";
import { getActiveServices, getDynamicSiteConfig } from "@/lib/site-data";

export async function Footer() {
  const [site, servicesList] = await Promise.all([
    getDynamicSiteConfig(),
    getActiveServices(),
  ]);
  const { contact } = site;
  const hasQuickMobileBar = Boolean(contact.phoneHref || contact.whatsappHref);

  return (
    <footer
      className={`border-t border-stone-line bg-surface ${
        hasQuickMobileBar ? "pb-20 md:pb-0" : ""
      }`}
    >
      <div className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <p className="font-[family-name:var(--font-manrope)] text-xl font-bold text-charcoal">
              {site.companyName}
            </p>
            <p className="mt-1 text-xs font-medium tracking-[0.12em] text-concrete uppercase">
              Përgjegjës: {site.ownerName}
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-concrete">
              Punime ndërtimore, fasadim, izolim, finitura, pllaka, hidraulikë
              dhe renovime të plota me komunikim të qartë dhe zbatim të rregullt.
            </p>
          </div>

          <div className="md:col-span-4">
            <h2 className="text-xs font-semibold tracking-[0.12em] text-charcoal uppercase">
              Shërbimet
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {servicesList.map((service) => (
                <li key={service.slug}>
                  <Link
                    href={`/sherbimet#${service.slug}`}
                    className="text-concrete transition-colors hover:text-brick"
                  >
                    {service.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4">
            <h2 className="text-xs font-semibold tracking-[0.12em] text-charcoal uppercase">
              Kontakti dhe faqet
            </h2>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div>
                <dt className="inline text-concrete">Telefon: </dt>
                <dd className="inline font-medium text-charcoal">
                  {contact.phoneHref && contact.phone ? (
                    <a
                      href={contact.phoneHref}
                      className="underline decoration-stone-line underline-offset-4 hover:text-brick"
                    >
                      {contact.phone}
                    </a>
                  ) : (
                    <span className="text-concrete">
                      [Për t&apos;u plotësuar nga pronari]
                    </span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="inline text-concrete">Email: </dt>
                <dd className="inline font-medium text-charcoal">
                  {contact.emailHref && contact.email ? (
                    <a
                      href={contact.emailHref}
                      className="underline decoration-stone-line underline-offset-4 hover:text-brick"
                    >
                      {contact.email}
                    </a>
                  ) : (
                    <span className="text-concrete">
                      [Për t&apos;u plotësuar nga pronari]
                    </span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="inline text-concrete">Lokacioni: </dt>
                <dd className="inline font-medium text-charcoal">
                  {contact.location ?? (
                    <span className="font-normal text-concrete">
                      [Për t&apos;u konfirmuar]
                    </span>
                  )}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              <Link href="/projektet" className="text-charcoal hover:text-brick">
                Projektet
              </Link>
              <Link href="/rreth-nesh" className="text-charcoal hover:text-brick">
                Rreth nesh
              </Link>
              <Link href="/kerko-oferte" className="text-charcoal hover:text-brick">
                Kërko projekt
              </Link>
              <Link href="/admin/login" className="text-charcoal hover:text-brick">
                Hyrja për ekipin
              </Link>
              <Link href="/privatesia" className="text-charcoal hover:text-brick">
                Privatësia
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-stone-line pt-6 text-xs text-concrete sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {site.companyName}. Të gjitha të drejtat të rezervuara.</p>
          <p>
            <Link href="/privatesia" className="hover:text-charcoal underline underline-offset-4">
              Njoftimi i privatësisë
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
