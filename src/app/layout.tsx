import type { Metadata, Viewport } from "next";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";
import { BottomNav } from "@/components/BottomNav";
import Script from "next/script";
import { SiteHeader } from "@/components/SiteHeader";
import { env } from "@/lib/env";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
// Serif per i titoli, in linea con il corsivo del logo
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], style: ["normal", "italic"] });

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: "SoS Beauty Skin – skincare senza recensioni false", template: "%s · SoS Beauty Skin" },
  description:
    "Cerca o scansiona un prodotto skincare: recensioni con acquisto verificato, pro e contro e difetti emersi dopo mesi di utilizzo.",
  applicationName: "SoS Beauty Skin",
  openGraph: { type: "website", locale: "it_IT", siteName: "SoS Beauty Skin" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf8f6" },
    { media: "(prefers-color-scheme: dark)", color: "#141011" },
  ],
};

const plausibleDomain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="it" className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <SiteHeader />
        <div className="flex flex-1 flex-col">{children}</div>
        <footer className="border-t border-border px-4 pt-8 pb-28 text-center text-xs text-muted sm:pb-8">
          <p>
            Comparatore indipendente. Alcuni link ai negozi sono di affiliazione: se acquisti riceviamo una
            piccola commissione, senza costi per te. Non influisce mai sui voti.
          </p>
          <p className="mt-2">
            Dati prodotto da{" "}
            <a className="underline" href="https://world.openbeautyfacts.org" rel="noopener">
              Open Beauty Facts
            </a>{" "}
            (ODbL), dai siti ufficiali delle marche e dalla community.{" "}
            <a className="underline" href="/come-funziona">
              Come verifichiamo le recensioni
            </a>
          </p>
        </footer>
        <BottomNav />
        {plausibleDomain && (
          <Script defer data-domain={plausibleDomain} src="https://plausible.io/js/script.tagged-events.js" />
        )}
      </body>
    </html>
  );
}
