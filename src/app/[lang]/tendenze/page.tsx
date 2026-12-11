import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { Icon } from "@/components/Icon";
import { SKIN_TYPES } from "@/lib/catalog/attributes";
import { ALL_SKINS, skinFilter } from "@/lib/favorites/skin";
import { CATEGORY_LABELS } from "@/lib/catalog/obf";
import { searchProducts } from "@/lib/search/search";

const PAGE_SIZE = 24;

export const metadata: Metadata = {
  title: "Di tendenza: la skincare più amata",
  description:
    "I prodotti skincare coreani e giapponesi con più recensioni sui negozi online, per categoria e tipo di pelle.",
};

function one(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export default async function TrendingPage(props: PageProps<"/[lang]/tendenze">) {
  const sp = await props.searchParams;
  const cat = one(sp.categoria);
  const categoria = cat && cat in CATEGORY_LABELS ? cat : undefined;
  const pelleRaw = one(sp.pelle);
  const { pelle } = await skinFilter(pelleRaw);
  const page = Math.max(1, Number(one(sp.pagina)) || 1);

  const results = await searchProducts({
    popolari: true,
    categoria,
    pelle,
    limit: PAGE_SIZE + 1,
    offset: (page - 1) * PAGE_SIZE,
  });
  const hasNext = results.length > PAGE_SIZE;
  const shown = results.slice(0, PAGE_SIZE);

  const href = (next: { categoria?: string; pelle?: string; pagina?: number }) => {
    const p = new URLSearchParams();
    const c = "categoria" in next ? next.categoria : categoria;
    const s = "pelle" in next ? next.pelle : pelle;
    if (c) p.set("categoria", c);
    // "tutte" serve solo a scavalcare il tipo di pelle del profilo
    if (s) p.set("pelle", s);
    else if (pelle || pelleRaw === ALL_SKINS) p.set("pelle", ALL_SKINS);
    if (next.pagina && next.pagina > 1) p.set("pagina", String(next.pagina));
    const q = p.toString();
    return q ? `/tendenze?${q}` : "/tendenze";
  };
  const chip = (active: boolean) =>
    `shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
      active ? "border-accent bg-accent text-white dark:text-stone-950" : "border-border bg-surface hover:border-accent/50"
    }`;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:py-10">
      <h1 className="text-3xl font-medium sm:text-4xl">Di tendenza</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        I prodotti con più recensioni sui negozi online da cui li abbiamo presi. Numeri e stelle sono dei
        negozi, non nostri: per le opinioni verificate guarda le recensioni nella scheda.
      </p>

      <nav aria-label="Categoria" className="-mx-4 mt-5 flex gap-2 overflow-x-auto chip-scroll px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <Link href={href({ categoria: undefined })} className={chip(!categoria)} aria-current={!categoria ? "true" : undefined}>
          Tutto
        </Link>
        {Object.entries(CATEGORY_LABELS)
          .filter(([id]) => id !== "altro")
          .map(([id, label]) => (
            <Link
              key={id}
              href={href({ categoria: categoria === id ? undefined : id })}
              className={chip(categoria === id)}
              aria-current={categoria === id ? "true" : undefined}
            >
              {label}
            </Link>
          ))}
      </nav>
      <nav aria-label="Tipo di pelle" className="-mx-4 mt-2 flex gap-2 overflow-x-auto chip-scroll px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <Link href={href({ pelle: undefined })} className={chip(!pelle)} aria-current={!pelle ? "true" : undefined}>
          Tutte le pelli
        </Link>
        {Object.entries(SKIN_TYPES).map(([id, label]) => (
          <Link
            key={id}
            href={href({ pelle: pelle === id ? undefined : id })}
            className={chip(pelle === id)}
            aria-current={pelle === id ? "true" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>

      {shown.length === 0 ? (
        <div className="card mt-6 flex flex-col items-center p-8 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
            <Icon name="search" className="h-5 w-5" />
          </span>
          <p className="mt-3 font-medium">Ancora niente qui</p>
          <p className="mt-1 max-w-sm text-sm text-muted">
            Nessun prodotto con questi filtri ha recensioni sui negozi. Prova a toglierne uno.
          </p>
          <Link href="/tendenze" className="btn-secondary mt-4">
            Togli i filtri
          </Link>
        </div>
      ) : (
        <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((p, i) => (
            <li key={p.id} className="relative">
              <span
                aria-label={`Posizione ${(page - 1) * PAGE_SIZE + i + 1}`}
                className="absolute -top-1.5 -left-1.5 z-10 flex h-6 min-w-6 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-semibold text-white shadow dark:text-stone-950"
              >
                {(page - 1) * PAGE_SIZE + i + 1}
              </span>
              <ProductCard p={p} showExternal />
            </li>
          ))}
        </ol>
      )}

      {(page > 1 || hasNext) && (
        <nav className="mt-8 flex items-center justify-between" aria-label="Pagine">
          {page > 1 ? (
            <Link className="btn-secondary" href={href({ pagina: page - 1 })}>
              <Icon name="arrowLeft" /> Precedenti
            </Link>
          ) : (
            <span />
          )}
          <span className="text-sm text-muted">Pagina {page}</span>
          {hasNext ? (
            <Link className="btn-secondary" href={href({ pagina: page + 1 })}>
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
