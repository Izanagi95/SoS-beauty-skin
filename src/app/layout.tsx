import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import { SiteHeader } from "@/components/SiteHeader";
import { env } from "@/lib/env";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: "Recensioni Reali – skincare senza recensioni false", template: "%s · Recensioni Reali" },
  description:
    "Cerca o scansiona un prodotto skincare: recensioni con acquisto verificato, pro e contro e difetti emersi dopo mesi di utilizzo.",
  applicationName: "Recensioni Reali",
  openGraph: { type: "website", locale: "it_IT", siteName: "Recensioni Reali" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf9" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0a09" },
  ],
};

const plausibleDomain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="it" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <SiteHeader />
        <div className="flex flex-1 flex-col">{children}</div>
        <footer className="border-t border-border px-4 py-8 text-center text-xs text-muted">
          <p>
            Comparatore indipendente. Alcuni link ai negozi sono di affiliazione: se acquisti riceviamo una
            piccola commissione, senza costi per te. Non influisce mai sui voti.
          </p>
          <p className="mt-2">
            Dati prodotto da{" "}
            <a className="underline" href="https://world.openbeautyfacts.org" rel="noopener">
              Open Beauty Facts
            </a>{" "}
            (ODbL).{" "}
            <a className="underline" href="/come-funziona">
              Come verifichiamo le recensioni
            </a>
          </p>
        </footer>
        {plausibleDomain && (
          <Script defer data-domain={plausibleDomain} src="https://plausible.io/js/script.tagged-events.js" />
        )}
      </body>
    </html>
  );
}
