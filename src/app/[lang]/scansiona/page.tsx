import type { Metadata } from "next";
import { features } from "@/lib/env";
import { getI18n } from "@/lib/i18n/server";
import { Scanner } from "./Scanner";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t("Scansiona un prodotto", "Scan a product"),
    description: t(
      "Inquadra il codice a barre o l'etichetta per vedere subito recensioni verificate, pro e contro.",
      "Point your camera at the barcode or label to instantly see verified reviews, pros and cons.",
    ),
  };
}

export default async function ScanPage() {
  const { t } = await getI18n();
  return (
    <main className="mx-auto w-full max-w-md px-4 py-4 sm:py-10">
      <h1 className="text-2xl font-medium sm:text-3xl">{t("Scansiona", "Scan")}</h1>
      <p className="mt-1 hidden text-sm text-muted sm:block">
        {t(
          "Inquadra il prodotto: riconosciamo il codice a barre o il nome scritto sulla confezione.",
          "Point at the product: we recognise the barcode or the name written on the packaging.",
        )}
      </p>
      <Scanner aiVision={features.ai} />
    </main>
  );
}
