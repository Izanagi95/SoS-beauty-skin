import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/ProductCard";
import { Icon } from "@/components/Icon";
import { getBrandBySlug } from "@/lib/catalog/queries";
import { searchProducts } from "@/lib/search/search";
import { getI18n } from "@/lib/i18n/server";

export const revalidate = 3600;
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata(props: PageProps<"/[lang]/brand/[slug]">): Promise<Metadata> {
  const brand = await getBrandBySlug((await props.params).slug);
  const { t, p } = await getI18n();
  if (!brand) return { title: t("Brand non trovato", "Brand not found") };
  return {
    title: t(
      `${brand.nome}: prodotti più affidabili e più segnalati`,
      `${brand.nome}: most reliable and most flagged products`,
    ),
    description: t(
      `Classifica dei prodotti ${brand.nome} per voto verificato e difetti segnalati dagli utenti.`,
      `${brand.nome} products ranked by verified rating and flaws reported by users.`,
    ),
    alternates: { canonical: p(`/brand/${brand.slug}`) },
  };
}

function Grid({ items }: { items: Awaited<ReturnType<typeof searchProducts>> }) {
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((p) => (
        <ProductCard key={p.id} p={p} />
      ))}
    </div>
  );
}

export default async function BrandPage(props: PageProps<"/[lang]/brand/[slug]">) {
  const brand = await getBrandBySlug((await props.params).slug);
  if (!brand) notFound();
  const { t, p: path } = await getI18n();
  const nome = brand.nome.replace(/-/g, " ");

  const all = await searchProducts({ brandId: brand.id, sort: "voto", limit: 100 });
  const reviewed = all.filter((p) => p.nRecensioni > 0);
  const best = reviewed.filter((p) => (p.votoMedio ?? 0) >= 3.5).slice(0, 6);
  const flagged = [...reviewed]
    .filter((p) => (p.nDifetti ?? 0) > 0 || (p.votoMedio ?? 5) < 3)
    .sort((a, b) => (b.nDifetti ?? 0) - (a.nDifetti ?? 0) || (a.votoMedio ?? 5) - (b.votoMedio ?? 5))
    .slice(0, 6);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:py-10">
      <div className="flex items-center gap-4">
        <span
          aria-hidden
          className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-accent-soft font-display text-2xl text-accent"
        >
          {nome.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="eyebrow">Brand</p>
          <h1 className="text-3xl leading-tight font-medium capitalize sm:text-4xl">{nome}</h1>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-full border border-border bg-surface px-3 py-1">{t(`${all.length} prodotti`, `${all.length} products`)}</span>
        <span className="rounded-full border border-border bg-surface px-3 py-1">{t(`${reviewed.length} con recensioni`, `${reviewed.length} with reviews`)}</span>
        {brand.sitoUfficiale && (
          <a
            href={brand.sitoUfficiale}
            rel="noopener"
            target="_blank"
            className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-accent hover:bg-accent-soft"
          >
            {t("Sito ufficiale", "Official website")} <Icon name="arrowRight" className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      {best.length > 0 && (
        <section className="mt-10" aria-labelledby="affidabili">
          <h2 id="affidabili" className="text-2xl font-medium">
            {t("I più affidabili", "Most reliable")}
          </h2>
          <Grid items={best} />
        </section>
      )}

      {flagged.length > 0 && (
        <section className="mt-10" aria-labelledby="segnalati">
          <h2 id="segnalati" className="text-2xl font-medium">
            {t("Con più segnalazioni negative", "Most negative reports")}
          </h2>
          <Grid items={flagged} />
        </section>
      )}

      {reviewed.length === 0 ? (
        <section className="mt-10" aria-labelledby="tutti">
          <h2 id="tutti" className="text-2xl font-medium">
            {t("Prodotti", "Products")}
          </h2>
          <p className="mt-1 text-sm text-muted">{t("Nessuna recensione ancora per questo brand: scrivi la prima.", "No reviews for this brand yet: write the first one.")}</p>
          <Grid items={all} />
        </section>
      ) : (
        <section className="mt-10" aria-labelledby="confronto">
          <h2 id="confronto" className="text-2xl font-medium">
            {t("Tutti i prodotti a confronto", "All products compared")}
          </h2>
          <div className="card mt-4 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-muted">
                <tr className="border-b border-border">
                  <th className="px-4 py-3 font-medium">{t("Prodotto", "Product")}</th>
                  <th className="px-3 py-3 font-medium">{t("Voto", "Rating")}</th>
                  <th className="px-3 py-3 font-medium">{t("Recensioni", "Reviews")}</th>
                  <th className="px-3 py-3 font-medium">{t("Difetti", "Flaws")}</th>
                  <th className="px-4 py-3 text-right font-medium">{t("Prezzo", "Price")}</th>
                </tr>
              </thead>
              <tbody>
                {all.map((p) => (
                  <tr key={p.id} className="border-b border-border/60 last:border-0 hover:bg-background">
                    <td className="px-4 py-3">
                      <Link href={path(`/prodotto/${p.slug}`)} className="font-medium hover:text-accent">
                        {p.nome}
                      </Link>
                    </td>
                    <td className="px-3 py-3">{p.votoMedio?.toFixed(1) ?? "–"}</td>
                    <td className="px-3 py-3">
                      {p.nRecensioni}
                      {p.nVerificate > 0 && <span className="text-ok"> · {t(`${p.nVerificate} verificate`, `${p.nVerificate} verified`)}</span>}
                    </td>
                    <td className="px-3 py-3">{p.nDifetti ?? "–"}</td>
                    <td className="px-4 py-3 text-right">{p.prezzoMin != null ? `${p.prezzoMin.toFixed(2)} €` : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}
