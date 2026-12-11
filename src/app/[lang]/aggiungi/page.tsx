import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { AddProductForm } from "./AddProductForm";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("Aggiungi un prodotto", "Add a product"), robots: { index: false } };
}

export default async function AddProductPage(props: PageProps<"/[lang]/aggiungi">) {
  const sp = await props.searchParams;
  const { t } = await getI18n();
  const ean = typeof sp.ean === "string" ? sp.ean : "";
  await requireUser(`/aggiungi${ean ? `?ean=${ean}` : ""}`);

  return (
    <main className="mx-auto w-full max-w-xl px-4 py-6 sm:py-10">
      <h1 className="text-3xl font-medium">{t("Aggiungi un prodotto", "Add a product")}</h1>
      <p className="mt-2 text-sm text-muted">
        {t(
          "Bastano due foto: fronte e retro con gli ingredienti. Lo controlliamo e lo pubblichiamo a breve, e tu guadagni punti.",
          "Just two photos: the front, and the back with the ingredients. We'll check it and publish it soon, and you earn points.",
        )}
      </p>
      <AddProductForm ean={ean} />
    </main>
  );
}
