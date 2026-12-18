# Diti Ndërtim — Web Aplikacioni Zyrtar

Faqe profesionale dhe panel privat administrimi për kompaninë e ndërtimtarisë **Diti Ndërtim**, nën përgjegjësinë e **Safet Bajramit**.

## Teknologjitë

- **Framework:** Next.js (App Router, TypeScript)
- **Stili:** Tailwind CSS (paleta arkitekturore: `#F3F1EB`, `#FFFFFF`, `#242724`, `#575A54`, `#B94F32`, `#D9D7CF`)
- **Databaza & ORM:** Neon PostgreSQL + Drizzle ORM
- **Validimi & Siguria:** Zod, `jose` (JWT `HttpOnly` cookie për `/admin`), rate limiting dhe headers sigurie

## Komandat kryesore

```bash
# Zhvillim lokal
npm run dev

# Kontrolli i tipave TypeScript
npx tsc --noEmit

# Kontrolli ESLint
npm run lint

# Build për prodhim
npm run build
```

## Konfigurimi i Databazës (Neon PostgreSQL)

1. Krijoni një projekt në Neon dhe kopjoni connection string me TLS (`?sslmode=require`).
2. Vendosni `DATABASE_URL` në `.env.local` (ose në Vercel Environment Variables).
3. Aplikoni skemën në databazë:

```bash
# Për zhvillim / sinkronizim të shpejtë
npx drizzle-kit push

# Ose gjeneroni dhe aplikoni migrimet për prodhim
npx drizzle-kit generate
npx drizzle-kit migrate
```

4. *(Opsionale — vetëm për zhvillim lokal)* Seed me të dhëna testuese `[DEMO]`:

```bash
npx tsx src/db/seed.ts
```

> **Shënim:** Seed-i bllokohet automatikisht kur `NODE_ENV=production` dhe projektet demo krijohen si të papublikuara (`published: false`).

## Konfigurimi i Panelit Admin (`/admin`)

1. Gjeneroni një `AUTH_SECRET` të rastësishëm (32+ bajt):
   ```bash
   openssl rand -base64 32
   ```
2. Gjeneroni `ADMIN_PASSWORD_HASH` me skriptin e integruar:
   ```bash
   npx tsx scripts/hash-password.ts "FjalekalimiJuajISigurt"
   ```
3. Vendosni `AUTH_SECRET`, `ADMIN_EMAIL` dhe `ADMIN_PASSWORD_HASH` në `.env.local` ose në Vercel.

## Publikimi në Vercel

1. Lidhni repository-n me Vercel.
2. Shtoni të gjitha variablat e listuara në `.env.example` te **Project Settings → Environment Variables**.
3. Sigurohuni që `DATABASE_URL` të përdorë `?sslmode=require` dhe `NEXT_PUBLIC_SITE_URL` të ketë domenin final `https://...`.
4. Ekzekutoni migrimin e databazës (`npx drizzle-kit push` ose `npx drizzle-kit migrate`) para ose gjatë deploy-it.

## Emaili dalës dhe rivendosja e fjalëkalimit

Email-et dërgohen me Gmail SMTP për kërkesat e reja për projekt, kërkesat e menaxherit për punëtorë dhe lidhjet e rivendosjes së fjalëkalimit të stafit.

1. Aktivizoni verifikimin me dy hapa në llogarinë Gmail që do të dërgojë email-et dhe krijoni një **App Password**.
2. Vendosni `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER` dhe `SMTP_APP_PASSWORD` në `.env.local` ose Vercel Environment Variables. `EMAIL_FROM` është opsionale; dërguesi parazgjedhur është `SMTP_USER`.
3. Vendosni `NOTIFICATION_EMAIL` për marrësin e brendshëm të kërkesave. Nëse lihet bosh, përdoret `ADMIN_EMAIL` dhe pastaj `SMTP_USER`.
4. Vendosni `NEXT_PUBLIC_SITE_URL` në domenin e prodhimit që lidhjet e rikuperimit të shkojnë te faqja e saktë.
5. Vendosni `CRON_SECRET` si sekret të rastësishëm në Vercel dhe aplikoni migrimet e databazës. Radha e email-eve provohet menjëherë dhe përsëritet automatikisht; linku i rivendosjes skadon pas 48 orësh dhe përdoret vetëm një herë.

Në planin Hobby, cron-i i Vercel kontrollon radhën një herë në ditë; në planet që lejojnë shpeshtësi më të madhe, orari mund të shkurtohet.

Emaili në formularin publik të kërkesës është opsional. Nëse jepet, klienti merr konfirmim; përndryshe kërkesa ruhet normalisht dhe njoftimi i brendshëm dërgohet te kompania.

## Të dhënat reale që duhen plotësuar nga pronari para publikimit

Faqja nuk përmban të dhëna të shpikura. Përpara publikimit final, plotësoni në variablat e mjedisit:

- `NEXT_PUBLIC_COMPANY_PHONE` — Numri real i telefonit
- `NEXT_PUBLIC_COMPANY_WHATSAPP` — Numri i WhatsApp (vetëm shifra, p.sh. `38344xxxxxx`)
- `NEXT_PUBLIC_COMPANY_EMAIL` — Emaili zyrtar i kompanisë
- `NEXT_PUBLIC_COMPANY_LOCATION` — Adresa ose qyteti i konfirmuar
- `NEXT_PUBLIC_SERVICE_AREAS` — Zonat e shërbimit të konfirmuara
- `NEXT_PUBLIC_COMPANY_HOURS` — Orari real i punës
- `NEXT_PUBLIC_MAPS_URL` — Linku i Google Maps (opsional)
- **Fotografitë dhe projektet reale:** Shtojini përmes `/admin` pas hyrjes.
