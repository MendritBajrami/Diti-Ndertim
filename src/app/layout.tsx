import type { Metadata } from "next";
import { Manrope, Inter } from "next/font/google";
import "./globals.css";
import { getSiteConfig } from "@/config/site";
import { getDynamicSiteConfig } from "@/lib/site-data";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { MobileQuickBar } from "@/components/MobileQuickBar";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const site = getSiteConfig();

export const metadata: Metadata = {
  metadataBase: new URL(site.siteUrl),
  title: {
    default: "Diti Ndërtim — Punime ndërtimore dhe renovime | Safet Bajrami",
    template: "%s | Diti Ndërtim",
  },
  description:
    "Diti Ndërtim, nën përgjegjësinë e Safet Bajramit: zidim dhe muraturë, fasadim dhe izolim, ngjyrosje dhe gletim, vendosje pllakash, punë hidraulike dhe renovime të plota.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "sq_AL",
    url: "/",
    siteName: "Diti Ndërtim",
    title: "Diti Ndërtim — Punime ndërtimore dhe renovime",
    description:
      "Shërbime profesionale ndërtimore dhe renovime nën përgjegjësinë e Safet Bajramit. Kërkoni projektin tuaj te Diti Ndërtim.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const dynamicSite = await getDynamicSiteConfig();
  return (
    <html
      lang="sq"
      className={`${manrope.variable} ${inter.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-stone-bg text-charcoal">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-sm focus:bg-charcoal focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
        >
          Kalo te përmbajtja kryesore
        </a>
        <Navbar />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <Footer />
        <MobileQuickBar
          phoneHref={dynamicSite.contact.phoneHref}
          whatsappHref={dynamicSite.contact.whatsappHref}
        />
      </body>
    </html>
  );
}
