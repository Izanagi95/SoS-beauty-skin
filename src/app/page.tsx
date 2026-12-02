import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { SearchBox } from "@/components/SearchBox";
import { SKIN_TYPES } from "@/lib/catalog/attributes";
import { searchProducts } from "@/lib/search/search";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";

export default async function Home(props: PageProps<"/">) {
  const sp = await props.searchParams;
  const top = await searchProducts({ sort: "voto", limit: 6 });

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16">
      {sp.account === "eliminato" && (
        <p role="status" className="mt-6 rounded-xl bg-accent-soft p-3 text-sm text-accent">
          Il tuo account e tutti i tuoi dati sono stati eliminati.
        </p>
      )}
      <section className="py-12 sm:py-16">
        <h1 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
          Recensioni skincare di chi l&apos;ha <span className="text-accent">comprato davvero</span>.
        </h1>
        <p className="mt-3 max-w-xl text-muted">
          Solo recensioni moderate, con acquisto verificato dallo scontrino. Pro, contro e difetti emersi dopo
          mesi di utilizzo. Mai annunci sponsorizzati.
        </p>
        <div className="mt-6 flex max-w-2xl flex-col gap-3 sm:flex-row">
          <SearchBox />
          <Link href="/scansiona" className="btn-secondary !py-3 sm:shrink-0">
            <Icon name="scan" /> Scansiona
          </Link>
        </div>
      </section>

      <section aria-labelledby="pelle" className="mb-10">
        <h2 id="pelle" className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
          Per tipo di pelle
        </h2>
        <div className="flex flex-wrap gap-2">
          {Object.entries(SKIN_TYPES).map(([id, label]) => (
            <Link key={id} href={`/cerca?pelle=${id}`} className="btn-secondary">
              {label}
            </Link>
          ))}
          <Link href="/cerca?senzaProfumo=1" className="btn-secondary">
            Senza profumo
          </Link>
        </div>
      </section>

      {top.length > 0 && (
        <section aria-labelledby="top">
          <h2 id="top" className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
            Voto verificato più alto
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {top.map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
