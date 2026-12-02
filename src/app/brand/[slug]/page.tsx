import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/ProductCard";
import { getBrandBySlug } from "@/lib/catalog/queries";
import { searchProducts } from "@/lib/search/search";

export const revalidate = 3600;
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata(props: PageProps<"/brand/[slug]">): Promise<Metadata> {
  const brand = await getBrandBySlug((await props.params).slug);
  if (!brand) return { title: "Brand non trovato" };
  return {
    title: `${brand.nome}: prodotti più affidabili e più segnalati`,
    description: `Classifica dei prodotti ${brand.nome} per voto verificato e difetti segnalati dagli utenti.`,
    alternates: { canonical: `/brand/${brand.slug}` },
  };
}

export default async function BrandPage(props: PageProps<"/brand/[slug]">) {
  const brand = await getBrandBySlug((await props.params).slug);
  if (!brand) notFound();

  const all = await searchProducts({ brandId: brand.id, sort: "voto", limit: 100 });
  const reviewed = all.filter((p) => p.nRecensioni > 0);
  const best = reviewed.filter((p) => (p.votoMedio ?? 0) >= 3.5).slice(0, 6);
  const flagged = [...reviewed]
    .filter((p) => (p.nDifetti ?? 0) > 0 || (p.votoMedio ?? 5) < 3)
    .sort((a, b) => (b.nDifetti ?? 0) - (a.nDifetti ?? 0) || (a.votoMedio ?? 5) - (b.votoMedio ?? 5))
    .slice(0, 6);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6">
      <h1 className="text-2xl font-semibold">{brand.nome}</h1>
      <p className="mt-1 text-sm text-muted">
        {all.length} prodotti · {reviewed.length} con recensioni
        {brand.sitoUfficiale && (
          <>
            {" · "}
            <a href={brand.sitoUfficiale} rel="noopener" target="_blank" className="underline">
              Sito ufficiale
            </a>
          </>
        )}
      </p>

      {best.length > 0 && (
        <section className="mt-6" aria-labelledby="affidabili">
          <h2 id="affidabili" className="mb-3 font-semibold">
            I più affidabili
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {best.map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        </section>
      )}

      {flagged.length > 0 && (
        <section className="mt-8" aria-labelledby="segnalati">
          <h2 id="segnalati" className="mb-3 font-semibold">
            Con più segnalazioni negative
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {flagged.map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        </section>
      )}

      <section className="mt-8" aria-labelledby="confronto">
        <h2 id="confronto" className="mb-3 font-semibold">
          Tutti i prodotti a confronto
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="text-muted">
              <tr className="border-b border-border">
                <th className="py-2 pr-3 font-medium">Prodotto</th>
                <th className="py-2 pr-3 font-medium">Voto</th>
                <th className="py-2 pr-3 font-medium">Recensioni</th>
                <th className="py-2 pr-3 font-medium">Difetti segnalati</th>
                <th className="py-2 font-medium">Prezzo</th>
              </tr>
            </thead>
            <tbody>
              {all.map((p) => (
                <tr key={p.id} className="border-b border-border/60">
                  <td className="py-2 pr-3">
                    <a href={`/prodotto/${p.slug}`} className="hover:underline">
                      {p.nome}
                    </a>
                  </td>
                  <td className="py-2 pr-3">{p.votoMedio?.toFixed(1) ?? "—"}</td>
                  <td className="py-2 pr-3">
                    {p.nRecensioni}
                    {p.nVerificate > 0 && <span className="text-muted"> ({p.nVerificate} verificate)</span>}
                  </td>
                  <td className="py-2 pr-3">{p.nDifetti ?? "—"}</td>
                  <td className="py-2">{p.prezzoMin != null ? `${p.prezzoMin.toFixed(2)} €` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
