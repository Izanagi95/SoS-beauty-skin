"use client";

import { useI18n } from "@/lib/i18n/client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const { t } = useI18n();
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">{t("Qualcosa è andato storto", "Something went wrong")}</h1>
      <p className="mt-2 text-sm text-muted">{t("Riprova tra qualche istante.", "Please try again in a moment.")}</p>
      <button onClick={reset} className="btn-primary mt-6">
        {t("Riprova", "Try again")}
      </button>
    </main>
  );
}
