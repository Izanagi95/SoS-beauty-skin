import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import { AccountLinks } from "./AccountLinks";
import { LangSwitch } from "./LangSwitch";

/** Header statico: lo stato di accesso viene letto lato client, così le pagine restano cacheabili. */
export async function SiteHeader() {
  const { t, p } = await getI18n();
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
      <nav className="mx-auto flex max-w-5xl items-center gap-1 px-4 py-3">
        <Link
          href={p("/")}
          aria-label="SoS Beauty Skin, home"
          className="mr-auto flex items-center gap-2 text-lg font-semibold tracking-tight"
        >
          {/* Il logo contiene già "SoS": accanto solo il resto del nome */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="" width={32} height={32} className="h-8 w-8 rounded-lg" />
          <span className="font-display text-xl italic text-accent">Beauty Skin</span>
        </Link>
        {/* Su telefono Cerca e Scansiona sono nella barra in basso */}
        <Link href={p("/cerca")} className="hidden rounded-lg px-3 py-1.5 text-sm hover:bg-surface sm:inline-flex">
          {t("Cerca", "Search")}
        </Link>
        <Link href={p("/scansiona")} className="hidden rounded-lg px-3 py-1.5 text-sm hover:bg-surface sm:inline-flex">
          {t("Scansiona", "Scan")}
        </Link>
        <Link href={p("/tendenze")} className="hidden rounded-lg px-3 py-1.5 text-sm hover:bg-surface sm:inline-flex">
          {t("Di tendenza", "Trending")}
        </Link>
        <LangSwitch />
        <AccountLinks />
      </nav>
    </header>
  );
}
