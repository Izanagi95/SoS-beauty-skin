"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Pagine in cui su mobile si vedono le note a piè di pagina; nelle altre (app) bastano su desktop. */
const MOBILE_FOOTER = ["/", "/come-funziona", "/privacy"];

/**
 * Su mobile le schermate tipo app (scanner, ricerca, accesso, profilo) non mostrano il footer:
 * altrimenti anche le pagine corte scorrerebbero. Resta uno spazio per la barra di navigazione in basso.
 */
export function SiteFooter({ children }: { children: ReactNode }) {
  // Il percorso può arrivare con o senza prefisso di lingua (/it è riscritto dal proxy): lo togliamo
  const path = usePathname().replace(/^\/(it|en)(?=\/|$)/, "") || "/";
  const mobile = MOBILE_FOOTER.includes(path);
  return (
    <>
      <footer
        className={`border-t border-border px-4 pt-5 pb-[calc(5.5rem+env(safe-area-inset-bottom))] text-center text-[11px] leading-relaxed text-muted sm:block sm:pt-8 sm:pb-8 sm:text-xs ${mobile ? "" : "hidden"}`}
      >
        {children}
      </footer>
      {!mobile && <div aria-hidden className="h-[calc(4.5rem+env(safe-area-inset-bottom))] sm:hidden" />}
    </>
  );
}
