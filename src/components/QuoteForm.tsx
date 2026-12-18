"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { SERVICES, type ServiceItem } from "@/config/site";
import { isValidKosovoPhoneNumber, quoteRequestSchema } from "@/lib/validation";

interface QuoteFormProps {
  defaultService?: string;
  services?: ServiceItem[];
}

type FieldErrors = Partial<Record<string, string>>;

const COMMON_EMAIL_DOMAIN_TYPOS: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gmail.con": "gmail.com",
  "hotmal.com": "hotmail.com",
  "hotmai.com": "hotmail.com",
  "hotmail.con": "hotmail.com",
  "yahoo.con": "yahoo.com",
  "yaho.com": "yahoo.com",
};

function suggestEmailCorrection(value: string): string | null {
  const trimmed = value.trim();
  const atIndex = trimmed.lastIndexOf("@");
  if (atIndex < 1) return null;
  const localPart = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1).toLowerCase();
  const correctedDomain = COMMON_EMAIL_DOMAIN_TYPOS[domain];
  return correctedDomain ? `${localPart}@${correctedDomain}` : null;
}

export function QuoteForm({
  defaultService = "",
  services = SERVICES,
}: QuoteFormProps) {
  const validDefault = services.some((s) => s.slug === defaultService)
    ? defaultService
    : "";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const emailSuggestion = suggestEmailCorrection(email);
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [serviceType, setServiceType] = useState(validDefault);
  const [areaSqm, setAreaSqm] = useState("");
  const [description, setDescription] = useState("");
  const [website, setWebsite] = useState("");

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;

    setServerError(null);
    setFieldErrors({});

    const payload = {
      name,
      email,
      phone,
      location,
      serviceType,
      areaSqm,
      description,
      website,
    };

    const parsed = quoteRequestSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        fieldErrors?: FieldErrors;
        emailSent?: boolean;
      } | null;

      if (!response.ok) {
        if (data?.fieldErrors) {
          setFieldErrors(data.fieldErrors);
        }
        setServerError(
          data?.error ??
            "Nuk u arrit dërgimi i kërkesës. Ju lutemi provoni përsëri."
        );
        return;
      }

      setSubmitted(true);
      setName("");
      setEmail("");
      setPhone("");
      setLocation("");
      setServiceType(validDefault);
      setAreaSqm("");
      setDescription("");
      setWebsite("");
    } catch {
      setServerError(
        "Lidhja me serverin dështoi. Kontrolloni internetin dhe provoni përsëri."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div
        role="status"
        className="rounded-sm border border-stone-line bg-surface p-8"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2
            className="mt-0.5 h-6 w-6 shrink-0 text-brick"
            aria-hidden="true"
          />
          <div>
            <h2 className="font-[family-name:var(--font-manrope)] text-xl font-bold text-charcoal">
              Kërkesa u dërgua me sukses
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-concrete">
              Faleminderit. Kërkesa juaj për projekt u regjistrua dhe do të
              shqyrtohet nga përgjegjësi i kompanisë për t&apos;ju kontaktuar
              në numrin e dhënë.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-sm border border-charcoal px-4 py-2 text-sm font-semibold text-charcoal transition-colors hover:bg-stone-bg"
              >
                Dërgo një kërkesë tjetër
              </button>
              <Link
                href="/"
                className="inline-flex min-h-[44px] items-center justify-center rounded-sm bg-brick px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brick-hover"
              >
                Kthehu në ballinë
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-sm border border-stone-line bg-surface p-6 sm:p-8"
    >
      {serverError && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2.5 rounded-sm border border-brick bg-brick/5 p-4 text-sm text-charcoal"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-brick"
            aria-hidden="true"
          />
          <span>{serverError}</span>
        </div>
      )}

      {/* Fusha e fshehur kundër automatizimit */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="quote-website">Website</label>
        <input
          id="quote-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="quote-name"
            className="block text-sm font-semibold text-charcoal"
          >
            Emri dhe mbiemri <span className="text-brick">*</span>
          </label>
          <input
            id="quote-name"
            name="name"
            type="text"
            required
            maxLength={120}
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? "error-name" : undefined}
            className="mt-1.5 block min-h-[44px] w-full rounded-sm border border-stone-line bg-white px-3.5 py-2 text-sm text-charcoal placeholder:text-concrete/70"
            placeholder="p.sh. Arben Krasniqi"
          />
          {fieldErrors.name && (
            <p id="error-name" className="mt-1.5 text-xs font-medium text-brick">
              {fieldErrors.name}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="quote-email" className="block text-sm font-semibold text-charcoal">
            Emaili (opsional)
          </label>
          <p className="mt-1 text-xs text-concrete">Për ta shqyrtuar kërkesën më shpejt, ju rekomandojmë të plotësoni emailin.</p>
          <input
            id="quote-email"
            name="email"
            type="email"
            maxLength={160}
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "error-email" : undefined}
            className="mt-1.5 block min-h-[44px] w-full rounded-sm border border-stone-line bg-white px-3.5 py-2 text-sm text-charcoal"
            placeholder="p.sh. emri@email.com"
          />
          {emailSuggestion && !fieldErrors.email && (
            <p role="status" className="mt-1.5 text-xs text-concrete">
              Mos deshët të shkruani{" "}
              <button type="button" onClick={() => setEmail(emailSuggestion)} className="font-semibold text-brick underline underline-offset-2">
                {emailSuggestion}
              </button>
              ?
            </p>
          )}
          {fieldErrors.email && <p id="error-email" className="mt-1.5 text-xs font-medium text-brick">{fieldErrors.email}</p>}
        </div>

        <div>
          <label
            htmlFor="quote-phone"
            className="block text-sm font-semibold text-charcoal"
          >
            Numri i telefonit <span className="text-brick">*</span>
          </label>
          <input
            id="quote-phone"
            name="phone"
            type="tel"
            required
            maxLength={40}
            autoComplete="tel"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              setFieldErrors((current) => ({ ...current, phone: undefined }));
            }}
            onBlur={() => {
              if (phone.trim() && !isValidKosovoPhoneNumber(phone)) {
                setFieldErrors((current) => ({
                  ...current,
                  phone: "Për Kosovë përdorni prefikset 043, 044, 045, 046, 048 ose 049. Për diasporë, shkruani + dhe 8–15 shifra.",
                }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.phone)}
            aria-describedby={fieldErrors.phone ? "error-phone" : undefined}
            className="mt-1.5 block min-h-[44px] w-full rounded-sm border border-stone-line bg-white px-3.5 py-2 text-sm text-charcoal placeholder:text-concrete/70"
            placeholder="p.sh. 044 123 456 ose +383 44 123 456"
          />
          <p className="mt-1 text-xs text-concrete">Kosovë: 043, 044, 045, 046, 048 ose 049 me 6 shifra pas prefiksit. Diasporë: numër që fillon me + dhe ka 8–15 shifra.</p>
          {fieldErrors.phone && (
            <p id="error-phone" className="mt-1.5 text-xs font-medium text-brick">
              {fieldErrors.phone}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="quote-location"
            className="block text-sm font-semibold text-charcoal"
          >
            Qyteti / Lokacioni <span className="text-brick">*</span>
          </label>
          <input
            id="quote-location"
            name="location"
            type="text"
            required
            maxLength={140}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            aria-invalid={Boolean(fieldErrors.location)}
            aria-describedby={
              fieldErrors.location ? "error-location" : undefined
            }
            className="mt-1.5 block min-h-[44px] w-full rounded-sm border border-stone-line bg-white px-3.5 py-2 text-sm text-charcoal placeholder:text-concrete/70"
            placeholder="Qyteti ose lagjja e objektit"
          />
          {fieldErrors.location && (
            <p
              id="error-location"
              className="mt-1.5 text-xs font-medium text-brick"
            >
              {fieldErrors.location}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="quote-service"
            className="block text-sm font-semibold text-charcoal"
          >
            Lloji i shërbimit <span className="text-brick">*</span>
          </label>
          <select
            id="quote-service"
            name="serviceType"
            required
            value={serviceType}
            onChange={(e) => setServiceType(e.target.value)}
            aria-invalid={Boolean(fieldErrors.serviceType)}
            aria-describedby={
              fieldErrors.serviceType ? "error-serviceType" : undefined
            }
            className="mt-1.5 block min-h-[44px] w-full rounded-sm border border-stone-line bg-white px-3.5 py-2 text-sm text-charcoal"
          >
            <option value="">Zgjidhni shërbimin...</option>
            {services.map((service) => (
              <option key={service.slug} value={service.slug}>
                {service.title}
              </option>
            ))}
            <option value="te-tjera">Të tjera</option>
          </select>
          {fieldErrors.serviceType && (
            <p
              id="error-serviceType"
              className="mt-1.5 text-xs font-medium text-brick"
            >
              {fieldErrors.serviceType}
            </p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="quote-area"
            className="block text-sm font-semibold text-charcoal"
          >
            Sipërfaqja e përafërt (opsionale)
          </label>
          <input
            id="quote-area"
            name="areaSqm"
            type="text"
            maxLength={40}
            value={areaSqm}
            onChange={(e) => setAreaSqm(e.target.value)}
            aria-invalid={Boolean(fieldErrors.areaSqm)}
            aria-describedby={fieldErrors.areaSqm ? "error-areaSqm" : undefined}
            className="mt-1.5 block min-h-[44px] w-full rounded-sm border border-stone-line bg-white px-3.5 py-2 text-sm text-charcoal placeholder:text-concrete/70"
            placeholder="p.sh. 140 m² ose 2 banjo"
          />
          {fieldErrors.areaSqm && (
            <p
              id="error-areaSqm"
              className="mt-1.5 text-xs font-medium text-brick"
            >
              {fieldErrors.areaSqm}
            </p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="quote-description"
            className="block text-sm font-semibold text-charcoal"
          >
            Përshkrimi i punës <span className="text-brick">*</span>
          </label>
          <textarea
            id="quote-description"
            name="description"
            required
            rows={5}
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            aria-invalid={Boolean(fieldErrors.description)}
            aria-describedby={
              fieldErrors.description ? "error-description" : undefined
            }
            className="mt-1.5 block w-full rounded-sm border border-stone-line bg-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-concrete/70"
            placeholder="Përshkruani shkurtimisht punën që nevojitet, gjendjen aktuale të objektit dhe çfarë dëshironi të realizoni."
          />
          {fieldErrors.description && (
            <p
              id="error-description"
              className="mt-1.5 text-xs font-medium text-brick"
            >
              {fieldErrors.description}
            </p>
          )}
        </div>
      </div>

      <p className="mt-5 text-xs leading-relaxed text-concrete">
        Të dhënat e dërguara përdoren vetëm për t&apos;ju kontaktuar lidhur me
        këtë kërkesë. Lexoni{" "}
        <Link
          href="/privatesia"
          className="font-medium text-charcoal underline underline-offset-4 hover:text-brick"
        >
          njoftimin e privatësisë
        </Link>
        .
      </p>

      <div className="mt-6">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-[46px] w-full items-center justify-center rounded-sm bg-brick px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brick-hover disabled:cursor-not-allowed disabled:opacity-65 sm:w-auto"
        >
          {submitting ? "Duke dërguar kërkesën..." : "Dërgo kërkesën: Kërko projekt"}
        </button>
      </div>
    </form>
  );
}
