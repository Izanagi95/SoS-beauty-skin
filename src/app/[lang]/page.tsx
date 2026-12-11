import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { SearchBox } from "@/components/SearchBox";
import { SKIN_TYPES } from "@/lib/catalog/attributes";
import { searchProducts } from "@/lib/search/search";
import { Icon, type IconName } from "@/components/Icon";

export const dynamic = "force-dynamic";

const PROMISES: { icon: IconName; title: string; text: string }[] = [
  { icon: "receipt", title: "Acquisto verificato", text: "Lo scontrino conferma che il prodotto è stato comprato davvero." },
  { icon: "clock", title: "Dopo mesi d'uso", text: "Pro, contro e difetti emersi col tempo, non solo la prima impressione." },
  { icon: "ban", title: "Zero sponsor", text: "Nessun brand paga per comparire o per alzare un voto." },
];

export default async function Home(props: PageProps<"/[lang]">) {
  const sp = await props.searchParams;
  const [top, popolari] = await Promise.all([
    searchProducts({ sort: "voto", limit: 6 }),
    searchProducts({ popolari: true, limit: 60 }),
  ]);
  const trending = mixTrending(popolari, 6);
  const hasReviews = top.some((p) => p.nRecensioni > 0);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16">
      {sp.account === "eliminato" && (
        <p role="status" className="mt-6 rounded-xl bg-accent-soft p-3 text-sm text-accent">
          Il tuo account e tutti i tuoi dati sono stati eliminati.
        </p>
      )}

      <section className="relative -mx-4 mb-6 overflow-hidden px-4 pt-8 pb-4 sm:mb-12 sm:pt-20 sm:pb-14">
        {/* Alone rosa morbido dietro al titolo */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-32 left-1/2 h-80 w-[40rem] -translate-x-1/2 rounded-full bg-accent-soft opacity-80 blur-3xl"
        />
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-ok">
            <Icon name="verified" className="h-3.5 w-3.5" /> Recensioni con scontrino
          </span>
          <h1 className="mt-5 max-w-2xl text-4xl leading-[1.1] font-medium sm:text-6xl">
            La skincare raccontata da chi l&apos;ha <em className="text-accent">comprata davvero</em>.
          </h1>
          <p className="mt-4 max-w-xl text-base text-muted sm:text-lg">
            Cerca un prodotto o inquadralo con la fotocamera: trovi voti verificati, pro e contro e difetti
            emersi dopo mesi di utilizzo.
          </p>
          <div className="mt-6 flex max-w-2xl flex-col gap-3 sm:mt-8 sm:flex-row">
            <SearchBox />
            <Link href="/scansiona" className="btn-secondary !py-3 sm:shrink-0">
              <Icon name="scan" /> Scansiona
            </Link>
          </div>
        </div>
      </section>

      <section aria-label="Come funziona" className="mb-10 grid gap-3 sm:mb-14 sm:grid-cols-3">
        {PROMISES.map((p) => (
          <div key={p.title} className="card flex gap-4 p-4 sm:block sm:p-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
              <Icon name={p.icon} className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-medium sm:mt-4">{p.title}</h2>
              <p className="mt-0.5 text-sm text-muted">{p.text}</p>
            </div>
          </div>
        ))}
      </section>

      <section aria-labelledby="pelle" className="mb-14">
        <h2 id="pelle" className="text-2xl font-medium">
          Per il tuo tipo di pelle
        </h2>
        <div className="mt-4 -mx-4 flex gap-2 overflow-x-auto chip-scroll px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {Object.entries(SKIN_TYPES).map(([id, label]) => (
            <Link key={id} href={`/cerca?pelle=${id}`} className="btn-secondary shrink-0 rounded-full">
              {label}
            </Link>
          ))}
          <Link href="/cerca?senzaProfumo=1" className="btn-secondary shrink-0 rounded-full">
            Senza profumo
          </Link>
        </div>
      </section>

      {trending.length > 0 && (
        <section aria-labelledby="tendenze" className="mb-14">
          <div className="flex items-end justify-between gap-4">
            <h2 id="tendenze" className="text-2xl font-medium">
              Di tendenza
            </h2>
            <Link href="/tendenze" className="inline-flex items-center gap-1 text-sm text-accent">
              Vedi la classifica <Icon name="arrowRight" className="h-3.5 w-3.5" />
            </Link>
          </div>
          <p className="mt-1 text-sm text-muted">I più recensiti sui negozi online.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {trending.map((p) => (
              <ProductCard key={p.id} p={p} showExternal />
            ))}
          </div>
        </section>
      )}

      {/* Senza recensioni nostre "Dal catalogo" sarebbe una lista a caso: basta la classifica sopra */}
      {top.length > 0 && (hasReviews || trending.length === 0) && (
        <section aria-labelledby="top">
          <div className="flex items-end justify-between gap-4">
            <h2 id="top" className="text-2xl font-medium">
              {hasReviews ? "I più amati" : "Dal catalogo"}
            </h2>
            <Link href="/cerca?ordina=voto" className="inline-flex items-center gap-1 text-sm text-accent">
              Vedi tutti <Icon name="arrowRight" className="h-3.5 w-3.5" />
            </Link>
          </div>
          <p className="mt-1 text-sm text-muted">
            {hasReviews
              ? "Voto medio più alto tra le recensioni verificate."
              : "Ancora poche recensioni: scrivi la prima su un prodotto che usi."}
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {top.map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

/** "Di tendenza" vario: al massimo un prodotto per marca, alternando i negozi di origine. */
function mixTrending<T extends { brand: string | null; esterne: { negozio: string } | null }>(hits: T[], n: number): T[] {
  const perNegozio = new Map<string, T[]>();
  const marche = new Set<string>();
  for (const h of hits) {
    const marca = h.brand ?? "";
    if (marche.has(marca)) continue;
    marche.add(marca);
    const k = h.esterne?.negozio ?? "";
    perNegozio.set(k, [...(perNegozio.get(k) ?? []), h]);
  }
  const code = [...perNegozio.values()];
  const out: T[] = [];
  while (out.length < n && code.some((c) => c.length)) for (const c of code) if (c.length && out.length < n) out.push(c.shift()!);
  return out;
}
