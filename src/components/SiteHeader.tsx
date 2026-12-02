import Link from "next/link";
import { AccountLinks } from "./AccountLinks";

/** Header statico: lo stato di accesso viene letto lato client, così le pagine restano cacheabili. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
      <nav className="mx-auto flex max-w-5xl items-center gap-1 px-4 py-3">
        <Link
          href="/"
          aria-label="SoS Beauty Skin, home"
          className="mr-auto flex items-center gap-2 text-lg font-semibold tracking-tight"
        >
          {/* Il logo contiene già "SoS": accanto solo il resto del nome */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="" width={32} height={32} className="h-8 w-8 rounded-lg" />
          <span className="text-accent">Beauty Skin</span>
        </Link>
        <Link href="/cerca" className="rounded-lg px-2 py-1.5 text-sm hover:bg-surface">
          Cerca
        </Link>
        <Link href="/scansiona" className="rounded-lg px-2 py-1.5 text-sm hover:bg-surface">
          Scansiona
        </Link>
        <AccountLinks />
      </nav>
    </header>
  );
}
