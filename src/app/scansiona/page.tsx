import type { Metadata } from "next";
import { features } from "@/lib/env";
import { Scanner } from "./Scanner";

export const metadata: Metadata = {
  title: "Scansiona un prodotto",
  description:
    "Inquadra il codice a barre o l'etichetta per vedere subito recensioni verificate, pro e contro.",
};

export default function ScanPage() {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-4 sm:py-10">
      <h1 className="text-2xl font-medium sm:text-3xl">Scansiona</h1>
      <p className="mt-1 hidden text-sm text-muted sm:block">
        Inquadra il prodotto: riconosciamo il codice a barre o il nome scritto sulla confezione.
      </p>
      <Scanner aiVision={features.ai} />
    </main>
  );
}
