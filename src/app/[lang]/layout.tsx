import type { Metadata, Viewport } from "next";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";
import { BottomNav } from "@/components/BottomNav";
import Script from "next/script";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { env } from "@/lib/env";
import { LangProvider } from "@/lib/i18n/client";
import { getI18n } from "@/lib/i18n/server";
import { LANGS } from "@/lib/i18n/locales";
import "../globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
// Serif per i titoli, in linea con il corsivo del logo
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], style: ["normal", "italic"] });

export async function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { t, lang } = await getI18n();
  return {
    metadataBase: new URL(env.siteUrl),
    title: {
      default: t("SoS Beauty Skin – skincare senza recensioni false", "SoS Beauty Skin – skincare without fake reviews"),
      template: "%s · SoS Beauty Skin",
    },
    description: t(
      "Cerca o scansiona un prodotto skincare: recensioni con acquisto verificato, pro e contro e difetti emersi dopo mesi di utilizzo.",
      "Search or scan a skincare product: reviews with verified purchase, pros and cons, and flaws found after months of use.",
    ),
    applicationName: "SoS Beauty Skin",
    // App installabile nella lingua della pagina
    manifest: lang === "en" ? "/manifest-en.webmanifest" : "/manifest.webmanifest",
    openGraph: { type: "website", locale: lang === "en" ? "en_GB" : "it_IT", siteName: "SoS Beauty Skin" },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf8f6" },
    { media: "(prefers-color-scheme: dark)", color: "#141011" },
  ],
};

const plausibleDomain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const { lang, t, p } = await getI18n();
  return (
    <html lang={lang} className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <LangProvider lang={lang}>
        <SiteHeader />
        <div className="flex flex-1 flex-col">{children}</div>
        <SiteFooter>
          <p>
            {t(
              "Comparatore indipendente. Alcuni link ai negozi sono di affiliazione: se acquisti riceviamo una piccola commissione, senza costi per te. Non influisce mai sui voti.",
              "Independent comparison site. Some store links are affiliate links: if you buy, we get a small commission at no cost to you. It never affects ratings.",
            )}
          </p>
          <p className="mt-2">
            {t("Dati prodotto da", "Product data from")}{" "}
            <a className="underline" href="https://world.openbeautyfacts.org" rel="noopener">
              Open Beauty Facts
            </a>{" "}
            {t(
              "(ODbL), dai siti ufficiali delle marche e dalla community.",
              "(ODbL), official brand websites and the community.",
            )}{" "}
            <a className="underline" href={p("/come-funziona")}>
              {t("Come verifichiamo le recensioni", "How we verify reviews")}
            </a> ·{" "}
            <a className="underline" href={p("/privacy")}>
              {t("Privacy e cookie", "Privacy and cookies")}
            </a>
          </p>
        </SiteFooter>
        <BottomNav />
        {plausibleDomain && (
          <Script defer data-domain={plausibleDomain} src="https://plausible.io/js/script.tagged-events.js" />
        )}
        </LangProvider>
      </body>
    </html>
  );
}
