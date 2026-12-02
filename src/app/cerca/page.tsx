import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { SearchBox } from "@/components/SearchBox";
import { SKIN_TYPES } from "@/lib/catalog/attributes";
import { searchProducts, SORTS, type Sort } from "@/lib/search/search";
import { Icon } from "@/components/Icon";

const PAGE_SIZE = 24;

function one(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export async function generateMetadata(props: PageProps<"/cerca">): Promise<Metadata> {
  const q = one((await props.searchParams).q);
  return {
    title: q ? `Risultati per “${q}”` : "Cerca prodotti skincare",
    robots: { index: false, follow: true },
  };
}

export default async function SearchPage(props: PageProps<"/cerca">) {
  const sp = await props.searchParams;
  const q = one(sp.q)?.slice(0, 100) ?? "";
  const pelle = one(sp.pelle);
  const senzaProfumo = one(sp.senzaProfumo) === "1";
  const maxPrezzoRaw = Number(one(sp.maxPrezzo));
  const maxPrezzo = Number.isFinite(maxPrezzoRaw) && maxPrezzoRaw > 0 ? maxPrezzoRaw : undefined;
  const sortRaw = one(sp.ordina);
  const sort = sortRaw && sortRaw in SORTS ? (sortRaw as Sort) : undefined;
  const page = Math.max(1, Number(one(sp.pagina)) || 1);

  const validPelle = pelle && pelle in SKIN_TYPES ? pelle : undefined;
  const results = await searchProducts({
    q,
    pelle: validPelle,
    senzaProfumo,
    maxPrezzo,
    sort,
    limit: PAGE_SIZE + 1,
    offset: (page - 1) * PAGE_SIZE,
  });
  const hasNext = results.length > PAGE_SIZE;
  const shown = results.slice(0, PAGE_SIZE);

  const pageHref = (n: number) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && k !== "pagina") p.set(k, v);
    if (n > 1) p.set("pagina", String(n));
    return `/cerca?${p}`;
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6">
      <h1 className="sr-only">Cerca prodotti</h1>
      <SearchBox defaultValue={q} autoFocus={!q && !validPelle} />

      <form method="get" className="mt-4 flex flex-wrap items-end gap-3 text-sm">
        {q && <input type="hidden" name="q" value={q} />}
        <label>
          <span className="label">Tipo di pelle</span>
          <select name="pelle" defaultValue={validPelle ?? ""} className="input !py-2">
            <option value="">Tutti</option>
            {Object.entries(SKIN_TYPES).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="label">Prezzo massimo (€)</span>
          <input
            name="maxPrezzo"
            type="number"
            min={1}
            step={1}
            defaultValue={maxPrezzo}
            className="input !w-28 !py-2"
          />
        </label>
        <label>
          <span className="label">Ordina per</span>
          <select name="ordina" defaultValue={sort ?? ""} className="input !py-2">
            <option value="">{q ? SORTS.rilevanza : SORTS.voto}</option>
            {Object.entries(SORTS)
              .filter(([id]) => q || id !== "rilevanza")
              .map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
          </select>
        </label>
        <label className="flex items-center gap-2 pb-2.5">
          <input type="checkbox" name="senzaProfumo" value="1" defaultChecked={senzaProfumo} className="h-4 w-4" />
          Senza profumo
        </label>
        <button className="btn-secondary">Applica</button>
      </form>

      <p className="mt-6 text-sm text-muted">
        {shown.length === 0
          ? "Nessun prodotto trovato."
          : `${(page - 1) * PAGE_SIZE + 1}–${(page - 1) * PAGE_SIZE + shown.length} risultati`}
      </p>

      {shown.length === 0 && q && (
        <div className="card mt-3 p-4 text-sm">
          Non trovi il prodotto?{" "}
          <Link href="/aggiungi" className="font-medium text-accent underline">
            Aggiungilo con due foto
          </Link>
          .
        </div>
      )}

      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((p) => (
          <ProductCard key={p.id} p={p} />
        ))}
      </div>

      {(page > 1 || hasNext) && (
        <nav className="mt-6 flex justify-between" aria-label="Pagine">
          {page > 1 ? (
            <Link className="btn-secondary" href={pageHref(page - 1)}>
              <Icon name="arrowLeft" /> Precedenti
            </Link>
          ) : (
            <span />
          )}
          {hasNext && (
            <Link className="btn-secondary" href={pageHref(page + 1)}>
              Successivi <Icon name="arrowRight" />
            </Link>
          )}
        </nav>
      )}
    </main>
  );
}
