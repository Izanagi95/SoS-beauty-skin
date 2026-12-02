import Link from "next/link";
import type { SearchHit } from "@/lib/search/search";
import { ProductImage } from "./ProductImage";
import { Stars } from "./Stars";

export function ProductCard({ p }: { p: SearchHit }) {
  return (
    <Link href={`/prodotto/${p.slug}`} className="card flex gap-3 p-3 transition-shadow hover:shadow-md">
      <ProductImage src={p.immagineUrl} alt={p.nome} size={80} />
      <div className="min-w-0 flex-1">
        {p.brand && (
          // Alcune marche OBF arrivano come slug ("barbara-gould")
          <p className="line-clamp-1 text-xs font-medium uppercase tracking-wide text-muted">
            {p.brand.replace(/-/g, " ")}
          </p>
        )}
        <h3 className="line-clamp-2 font-medium leading-snug">{p.nome}</h3>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted">
          {p.votoMedio != null ? (
            <>
              <Stars value={p.votoMedio} size="text-sm" />
              <span>
                {p.votoMedio.toFixed(1)} · {p.nRecensioni} recensioni
                {p.nVerificate > 0 && ` (${p.nVerificate} verificate)`}
              </span>
            </>
          ) : (
            <span>Ancora nessuna recensione</span>
          )}
        </div>
        {p.prezzoMin != null && <p className="mt-1 text-sm font-medium">da {p.prezzoMin.toFixed(2)} €</p>}
      </div>
    </Link>
  );
}
