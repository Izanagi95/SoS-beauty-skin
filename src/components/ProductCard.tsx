import Link from "next/link";
import { productTypeLabel } from "@/lib/i18n/labels";
import { getI18n } from "@/lib/i18n/server";
import type { SearchHit } from "@/lib/search/search";
import { Icon } from "./Icon";
import { ZoomableImage } from "./ImageZoom";
import { ProductImage } from "./ProductImage";
import { Stars } from "./Stars";

/** Scheda ad altezza fissa: nella griglia tutte le schede hanno la stessa misura. */
export async function ProductCard({ p, showExternal = true }: { p: SearchHit; showExternal?: boolean }) {
  const { t, p: path, lang, locale } = await getI18n();
  const tipo = productTypeLabel(p.nome, lang);
  return (
    <Link
      href={path(`/prodotto/${p.slug}`)}
      className="card flex h-36 gap-4 overflow-hidden p-3 transition-shadow hover:shadow-md"
    >
      <span className="flex w-24 shrink-0 items-center justify-center rounded-xl bg-white">
        <ZoomableImage src={p.immagineUrl} alt={p.nome}>
          <ProductImage src={p.immagineUrl} alt={p.nome} size={96} />
        </ZoomableImage>
      </span>
      <div className="flex min-w-0 flex-1 flex-col py-0.5">
        {/* Alcune marche OBF arrivano come slug ("barbara-gould") */}
        <p className="truncate text-xs text-muted">
          <span className="font-medium uppercase tracking-wide">{p.brand ? p.brand.replace(/-/g, " ") : " "}</span>
          {tipo && <span className="text-accent"> · {tipo}</span>}
        </p>
        <h3 className="mt-0.5 line-clamp-2 font-medium leading-snug">{p.nome}</h3>
        {showExternal && p.esterne && (
          // Dato del negozio, non nostro: lo diciamo chiaramente
          <p className="mt-1 truncate text-xs text-muted">
            {p.esterne.voto != null && (
              <>
                <span className="text-amber-500">★</span>{" "}
                <span className="font-medium text-foreground">{p.esterne.voto.toLocaleString(locale)}</span> ·{" "}
              </>
            )}
            {t(
              `${p.esterne.recensioni.toLocaleString(locale)} recensioni su ${p.esterne.negozio}`,
              `${p.esterne.recensioni.toLocaleString(locale)} reviews on ${p.esterne.negozio}`,
            )}
          </p>
        )}
        <div className="mt-auto flex items-center gap-1.5 truncate text-sm text-muted">
          {p.votoMedio != null ? (
            <>
              <Stars value={p.votoMedio} size="text-sm" />
              <span className="font-medium text-foreground">{p.votoMedio.toFixed(1)}</span>
              <span className="truncate">· {p.nRecensioni}</span>
              {p.nVerificate > 0 && (
                <>
                  <Icon name="verified" className="h-3.5 w-3.5 text-ok" />
                  <span className="sr-only">{t(`${p.nVerificate} verificate`, `${p.nVerificate} verified`)}</span>
                </>
              )}
            </>
          ) : (
            // Con il voto del negozio già sopra, ripetere "nessuna recensione" toglie solo spazio al prezzo
            !(showExternal && p.esterne) && <span>{t("Nessuna recensione", "No reviews")}</span>
          )}
          {p.prezzoMin != null && (
            <span className="ml-auto shrink-0 font-medium text-foreground">
              {t("da", "from")} {p.prezzoMin.toLocaleString(locale, { style: "currency", currency: "EUR" })}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
