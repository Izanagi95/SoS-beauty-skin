import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";

export default async function NotFound() {
  const { t, p } = await getI18n();
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">{t("Pagina non trovata", "Page not found")}</h1>
      <p className="mt-2 text-sm text-muted">{t("Il prodotto potrebbe non essere ancora nel catalogo.", "The product might not be in our catalogue yet.")}</p>
      <div className="mt-6 flex gap-2">
        <Link href={p("/cerca")} className="btn-primary">
          {t("Cerca un prodotto", "Search for a product")}
        </Link>
        <Link href={p("/aggiungi")} className="btn-secondary">
          {t("Aggiungilo", "Add it")}
        </Link>
      </div>
    </main>
  );
}
