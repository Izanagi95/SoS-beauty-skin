import { Bar } from "@/components/Skeleton";
import { getI18n } from "@/lib/i18n/server";

/** Accesso: logo, titolo e riquadro con i pulsanti. */
export default async function Loading() {
  const { t } = await getI18n();
  return (
    <main className="mx-auto w-full max-w-sm px-4 py-5 sm:py-16" aria-busy="true" aria-label={t("Caricamento", "Loading")}>
      <Bar className="mx-auto h-11 w-11 rounded-2xl" />
      <Bar className="mx-auto mt-4 h-7 w-48" />
      <Bar className="mx-auto mt-3 h-4 w-60" />
      <div className="card mt-6 p-5">
        <Bar className="h-12 w-full rounded-xl" />
        <Bar className="mt-6 h-4 w-16" />
        <Bar className="mt-2 h-12 w-full rounded-xl" />
        <Bar className="mt-3 h-12 w-full rounded-xl" />
      </div>
    </main>
  );
}