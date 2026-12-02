import type { Metadata } from "next";
import { features } from "@/lib/env";
import { Scanner } from "./Scanner";

export const metadata: Metadata = {
  title: "Scansiona un prodotto",
  description: "Inquadra il codice a barre o l'etichetta per vedere subito recensioni verificate, pro e contro.",
};

export default function ScanPage() {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-6">
      <h1 className="text-2xl font-semibold">Scansiona un prodotto</h1>
      <p className="mt-1 text-sm text-muted">Inquadra il codice a barre o il nome sulla confezione: funziona anche con prodotti aperti o senza codice.</p>
      <Scanner aiVision={features.ai} />
    </main>
  );
}
