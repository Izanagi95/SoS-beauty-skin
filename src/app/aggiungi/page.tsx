import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { AddProductForm } from "./AddProductForm";

export const metadata: Metadata = { title: "Aggiungi un prodotto", robots: { index: false } };

export default async function AddProductPage(props: PageProps<"/aggiungi">) {
  const sp = await props.searchParams;
  const ean = typeof sp.ean === "string" ? sp.ean : "";
  await requireUser(`/aggiungi${ean ? `?ean=${ean}` : ""}`);

  return (
    <main className="mx-auto w-full max-w-xl px-4 py-6">
      <h1 className="text-2xl font-semibold">Aggiungi un prodotto</h1>
      <p className="mt-1 text-sm text-muted">
        Bastano due foto: fronte e retro con gli ingredienti. Lo verifichiamo e lo pubblichiamo entro poco.
      </p>
      <AddProductForm ean={ean} />
    </main>
  );
}
