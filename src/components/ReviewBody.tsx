"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import type { ReviewTranslation } from "@/lib/reviews/translate";

/**
 * Testo, pro e contro di una recensione. Se è scritta in un'altra lingua e c'è la traduzione,
 * mostra la traduzione con la possibilità di vedere l'originale.
 */
export function ReviewBody({
  originale,
  traduzione,
}: {
  originale: ReviewTranslation;
  traduzione: ReviewTranslation | null;
}) {
  const { t } = useI18n();
  const [mostraOriginale, setMostraOriginale] = useState(false);
  const r = traduzione && !mostraOriginale ? traduzione : originale;
  return (
    <>
      {r.testo && <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">{r.testo}</p>}
      {(r.pro || r.contro) && (
        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          {r.pro && (
            <div className="rounded-xl bg-ok-soft/60 p-3">
              <dt className="text-xs font-semibold uppercase tracking-wide text-ok">{t("Pro", "Pros")}</dt>
              <dd className="mt-1">{r.pro}</dd>
            </div>
          )}
          {r.contro && (
            <div className="rounded-xl bg-accent-soft/60 p-3">
              <dt className="text-xs font-semibold uppercase tracking-wide text-accent">{t("Contro", "Cons")}</dt>
              <dd className="mt-1">{r.contro}</dd>
            </div>
          )}
        </dl>
      )}
      {traduzione && (
        <p className="mt-2 text-xs text-muted">
          {mostraOriginale ? t("Testo originale", "Original text") : t("Tradotta automaticamente", "Automatically translated")}
          {" · "}
          <button type="button" className="underline" onClick={() => setMostraOriginale((v) => !v)}>
            {mostraOriginale ? t("Mostra traduzione", "Show translation") : t("Mostra originale", "Show original")}
          </button>
        </p>
      )}
    </>
  );
}
