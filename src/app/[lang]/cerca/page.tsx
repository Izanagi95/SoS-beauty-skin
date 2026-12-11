import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { SearchBox } from "@/components/SearchBox";
import { SKIN_TYPES } from "@/lib/catalog/attributes";
import { CONCERNS, isConcern } from "@/lib/catalog/concerns";
import { ALL_SKINS, skinFilter } from "@/lib/favorites/skin";
import { searchProducts, SORTS, type Sort } from "@/lib/search/search";
import { Icon } from "@/components/Icon";

const PAGE_SIZE = 24;

function one(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export async function generateMetadata(props: PageProps<"/[lang]/cerca">): Promise<Metadata> {
  const q = one((await props.searchParams).q);
  return {
    title: q ? `Risultati per “${q}”` : "Cerca prodotti skincare",
    robots: { index: false, follow: true },
  };
}

export default async function SearchPage(props: PageProps<"/[lang]/cerca">) {
  const sp = await props.searchParams;
  const q = one(sp.q)?.slice(0, 100) ?? "";
  const pelle = one(sp.pelle);
  const problemaRaw = one(sp.problema);
  const problema = isConcern(problemaRaw) ? problemaRaw : undefined;
  const senzaProfumo = one(sp.senzaProfumo) === "1";
  const maxPrezzoRaw = Number(one(sp.maxPrezzo));
  const maxPrezzo = Number.isFinite(maxPrezzoRaw) && maxPrezzoRaw > 0 ? maxPrezzoRaw : undefined;
  const sortRaw = one(sp.ordina);
  const sort = sortRaw && sortRaw in SORTS ? (sortRaw as Sort) : undefined;
  const page = Math.max(1, Number(one(sp.pagina)) || 1);

  const { pelle: validPelle, fromProfile } = await skinFilter(pelle);
  const results = await searchProducts({
    q,
    pelle: validPelle,
    problema,
    senzaProfumo,
    maxPrezzo,
    sort,
    limit: PAGE_SIZE + 1,
    offset: (page - 1) * PAGE_SIZE,
  });
  const hasNext = results.length > PAGE_SIZE;
  const shown = results.slice(0, PAGE_SIZE);

  /** Link che cambia un solo parametro, mantenendo gli altri e tornando a pagina 1. */
  const withParam = (key: string, value: string | null, keepPage = false) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && (keepPage || k !== "pagina")) p.set(k, v);
    if (value == null) p.delete(key);
    else p.set(key, value);
    const s = p.toString();
    return s ? `/cerca?${s}` : "/cerca";
  };
  const pageHref = (n: number) => withParam("pagina", n > 1 ? String(n) : null);
  const activeFilters = (validPelle ? 1 : 0) + (problema ? 1 : 0) + (senzaProfumo ? 1 : 0) + (maxPrezzo ? 1 : 0) + (sort ? 1 : 0);

  const chip = (active: boolean) =>
    `shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
      active ? "border-accent bg-accent text-white dark:text-stone-950" : "border-border bg-surface hover:border-accent/50"
    }`;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:py-10">
      <h1 className="text-3xl font-medium sm:text-4xl">{q ? <>Risultati per &ldquo;{q}&rdquo;</> : "Cerca"}</h1>
      <div className="mt-4">
        <SearchBox defaultValue={q} autoFocus={!q && !validPelle && !problema} />
      </div>

      {/* Filtri rapidi: un tocco, senza moduli */}
      <nav aria-label="Tipo di pelle" className="-mx-4 mt-4 flex gap-2 overflow-x-auto chip-scroll px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <Link href={withParam("pelle", ALL_SKINS)} className={chip(!validPelle)} aria-current={!validPelle ? "true" : undefined}>
          Tutte le pelli
        </Link>
        {Object.entries(SKIN_TYPES).map(([id, label]) => (
          <Link
            key={id}
            href={withParam("pelle", validPelle === id ? ALL_SKINS : id)}
            className={chip(validPelle === id)}
            aria-current={validPelle === id ? "true" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      <nav aria-label="Problema della pelle" className="-mx-4 mt-1 flex gap-2 overflow-x-auto chip-scroll px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {Object.entries(CONCERNS).map(([id, c]) => (
          <Link
            key={id}
            href={withParam("problema", problema === id ? null : id)}
            className={chip(problema === id)}
            aria-current={problema === id ? "true" : undefined}
          >
            {c.label}
          </Link>
        ))}
      </nav>
      {fromProfile && (
        <p className="mt-1 text-xs text-muted">
          Filtrato per il tipo di pelle del tuo{" "}
          <Link href="/profilo" className="underline underline-offset-2">
            profilo
          </Link>
          .
        </p>
      )}

      <details className="group mt-3" open={activeFilters > (validPelle ? 1 : 0) + (problema ? 1 : 0)}>
        <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-full px-1 py-1 text-sm font-medium text-muted hover:text-foreground">
          <Icon name="sliders" /> Altri filtri e ordinamento
          <Icon name="chevronDown" className="h-4 w-4 transition-transform group-open:rotate-180" />
        </summary>
        <form method="get" className="card mt-2 grid gap-4 p-4 text-sm sm:grid-cols-[1fr_auto_auto_auto] sm:items-end">
          {q && <input type="hidden" name="q" value={q} />}
          {problema && <input type="hidden" name="problema" value={problema} />}
          {(validPelle || pelle === ALL_SKINS) && <input type="hidden" name="pelle" value={validPelle ?? ALL_SKINS} />}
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
          <label>
            <span className="label">Prezzo massimo (€)</span>
            <input name="maxPrezzo" type="number" min={1} step={1} defaultValue={maxPrezzo} className="input !py-2 sm:!w-32" />
          </label>
          <label className="flex items-center gap-2 sm:pb-2.5">
            <input type="checkbox" name="senzaProfumo" value="1" defaultChecked={senzaProfumo} className="h-4 w-4 accent-[var(--accent)]" />
            Senza profumo
          </label>
          <button className="btn-primary">Applica</button>
        </form>
      </details>

      <p className="mt-6 text-sm text-muted">
        {shown.length === 0
          ? "Nessun prodotto trovato."
          : `${(page - 1) * PAGE_SIZE + 1}–${(page - 1) * PAGE_SIZE + shown.length} risultati`}
      </p>

      {shown.length === 0 && (
        <div className="card mt-3 flex flex-col items-center p-8 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
            <Icon name="search" className="h-5 w-5" />
          </span>
          <p className="mt-3 font-medium">Nessun risultato</p>
          <p className="mt-1 max-w-sm text-sm text-muted">
            Prova con meno parole o solo con il brand. Puoi anche inquadrare la confezione con la fotocamera.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link href="/scansiona" className="btn-secondary">
              <Icon name="scan" /> Scansiona
            </Link>
            <Link href="/aggiungi" className="btn-primary">
              Aggiungi il prodotto
            </Link>
          </div>
        </div>
      )}

      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((p) => (
          <ProductCard key={p.id} p={p} />
        ))}
      </div>

      {(page > 1 || hasNext) && (
        <nav className="mt-8 flex items-center justify-between" aria-label="Pagine">
          {page > 1 ? (
            <Link className="btn-secondary" href={pageHref(page - 1)}>
              <Icon name="arrowLeft" /> Precedenti
            </Link>
          ) : (
            <span />
          )}
          <span className="text-sm text-muted">Pagina {page}</span>
          {hasNext ? (
            <Link className="btn-secondary" href={pageHref(page + 1)}>
              Successivi <Icon name="arrowRight" />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </main>
  );
}
