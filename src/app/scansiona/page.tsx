import type { Metadata } from "next";
import { Scanner } from "./Scanner";

export const metadata: Metadata = {
  title: "Scansiona un prodotto",
  description: "Inquadra il codice a barre per vedere subito recensioni verificate, pro e contro.",
};

export default function ScanPage() {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-6">
      <h1 className="text-2xl font-semibold">Scansiona il codice a barre</h1>
      <p className="mt-1 text-sm text-muted">Inquadra il codice sulla confezione. Funziona anche in negozio.</p>
      <Scanner />
    </main>
  );
}
