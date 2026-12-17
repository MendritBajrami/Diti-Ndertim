"use client";

import { useState, type FormEvent } from "react";
import { PortalHeader } from "@/components/PortalHeader";

interface AdminContactsClientProps {
  userName: string;
  userEmail: string;
  initial: {
    phone: string;
    whatsapp: string;
    email: string;
    location: string;
    serviceAreas: string;
    hours: string;
    mapsUrl: string;
  };
}

export function AdminContactsClient({
  userName,
  userEmail,
  initial,
}: AdminContactsClientProps) {
  const [phone, setPhone] = useState(initial.phone);
  const [whatsapp, setWhatsapp] = useState(initial.whatsapp);
  const [email, setEmail] = useState(initial.email);
  const [location, setLocation] = useState(initial.location);
  const [serviceAreas, setServiceAreas] = useState(initial.serviceAreas);
  const [hours, setHours] = useState(initial.hours);
  const [mapsUrl, setMapsUrl] = useState(initial.mapsUrl);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setFeedback(null);
    setError(null);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone,
          whatsapp,
          email,
          location,
          serviceAreas,
          hours,
          mapsUrl,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;

      if (!res.ok) {
        setError(data?.error ?? "Nuk u ruajtën të dhënat e kontaktit.");
        return;
      }

      setFeedback(
        "Të dhënat e kontaktit u ruajtën dhe u përditësuan në faqen publike."
      );
    } catch {
      setError("Gabim rrjeti gjatë ruajtjes.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-stone-bg">
      <PortalHeader
        userName={userName}
        userEmail={userEmail}
        role="SUPERADMIN"
      />

      <main className="mx-auto max-w-[900px] px-4 py-8 sm:px-6 lg:px-8">
        <header className="border-b border-stone-line pb-6">
          <p className="text-xs font-semibold tracking-[0.14em] text-brick uppercase">
            Superadmin · Cilësimet
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-manrope)] text-2xl font-bold text-charcoal">
            Kontaktet e kompanisë
          </h1>
          <p className="mt-2 text-sm text-concrete">
            Ndryshoni numrin e telefonit, WhatsApp, emailin, lokacionin, zonat e
            shërbimit dhe orarin. Fushat e lëna bosh nuk shfaqen si lidhje
            publike.
          </p>
        </header>

        {feedback && (
          <div
            role="status"
            className="mt-6 rounded-sm border border-charcoal bg-surface px-4 py-3 text-sm font-medium text-charcoal"
          >
            {feedback}
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="mt-6 rounded-sm border border-brick bg-brick/5 px-4 py-3 text-sm font-medium text-brick"
          >
            {error}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="mt-6 rounded-sm border border-stone-line bg-surface p-6 sm:p-8"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="c-phone"
                className="block text-xs font-semibold text-charcoal uppercase"
              >
                Numri i telefonit
              </label>
              <input
                id="c-phone"
                type="text"
                maxLength={60}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="p.sh. +38345887611"
                className="mt-1.5 block min-h-[44px] w-full rounded-sm border border-stone-line bg-white px-3.5 text-sm text-charcoal"
              />
            </div>

            <div>
              <label
                htmlFor="c-whatsapp"
                className="block text-xs font-semibold text-charcoal uppercase"
              >
                WhatsApp (shifrat me prefiks)
              </label>
              <input
                id="c-whatsapp"
                type="text"
                maxLength={60}
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="p.sh. 38345887611"
                className="mt-1.5 block min-h-[44px] w-full rounded-sm border border-stone-line bg-white px-3.5 text-sm text-charcoal"
              />
            </div>

            <div>
              <label
                htmlFor="c-email"
                className="block text-xs font-semibold text-charcoal uppercase"
              >
                Emaili publik
              </label>
              <input
                id="c-email"
                type="email"
                maxLength={160}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="p.sh. info@ditindertim.com"
                className="mt-1.5 block min-h-[44px] w-full rounded-sm border border-stone-line bg-white px-3.5 text-sm text-charcoal"
              />
            </div>

            <div>
              <label
                htmlFor="c-hours"
                className="block text-xs font-semibold text-charcoal uppercase"
              >
                Orari i punës
              </label>
              <input
                id="c-hours"
                type="text"
                maxLength={160}
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                placeholder="p.sh. E Hënë – E Shtunë, 08:00 – 17:00"
                className="mt-1.5 block min-h-[44px] w-full rounded-sm border border-stone-line bg-white px-3.5 text-sm text-charcoal"
              />
            </div>

            <div>
              <label
                htmlFor="c-location"
                className="block text-xs font-semibold text-charcoal uppercase"
              >
                Lokacioni / Adresa
              </label>
              <input
                id="c-location"
                type="text"
                maxLength={200}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Lëreni bosh nëse nuk ka zyrë"
                className="mt-1.5 block min-h-[44px] w-full rounded-sm border border-stone-line bg-white px-3.5 text-sm text-charcoal"
              />
            </div>

            <div>
              <label
                htmlFor="c-areas"
                className="block text-xs font-semibold text-charcoal uppercase"
              >
                Zonat e shërbimit
              </label>
              <input
                id="c-areas"
                type="text"
                maxLength={240}
                value={serviceAreas}
                onChange={(e) => setServiceAreas(e.target.value)}
                placeholder="p.sh. Prishtinë, Ferizaj, Gjilan..."
                className="mt-1.5 block min-h-[44px] w-full rounded-sm border border-stone-line bg-white px-3.5 text-sm text-charcoal"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="c-maps"
                className="block text-xs font-semibold text-charcoal uppercase"
              >
                Linku i Google Maps (opsional, https://)
              </label>
              <input
                id="c-maps"
                type="url"
                maxLength={400}
                value={mapsUrl}
                onChange={(e) => setMapsUrl(e.target.value)}
                placeholder="https://maps.google.com/..."
                className="mt-1.5 block min-h-[44px] w-full rounded-sm border border-stone-line bg-white px-3.5 text-sm text-charcoal"
              />
            </div>
          </div>

          <div className="mt-6">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[44px] items-center justify-center rounded-sm bg-brick px-6 text-sm font-semibold text-white hover:bg-brick-hover disabled:opacity-65"
            >
              {saving ? "Duke ruajtur..." : "Ruaj kontaktet"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
