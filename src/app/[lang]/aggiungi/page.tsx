import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { AddProductForm } from "./AddProductForm";

export const metadata: Metadata = { title: "Aggiungi un prodotto", robots: { index: false } };

export default async function AddProductPage(props: PageProps<"/[lang]/aggiungi">) {
  const sp = await props.searchParams;
  const ean = typeof sp.ean === "string" ? sp.ean : "";
  await requireUser(`/aggiungi${ean ? `?ean=${ean}` : ""}`);

  return (
    <main className="mx-auto w-full max-w-xl px-4 py-6 sm:py-10">
      <h1 className="text-3xl font-medium">Aggiungi un prodotto</h1>
      <p className="mt-2 text-sm text-muted">
        Bastano due foto: fronte e retro con gli ingredienti. Lo controlliamo e lo pubblichiamo a breve, e tu
        guadagni punti.
      </p>
      <AddProductForm ean={ean} />
    </main>
  );
}
