import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductImage } from "@/components/ProductImage";
import { ShareButton } from "@/components/ShareButton";
import { Stars } from "@/components/Stars";
import type { SummaryPoint } from "@/lib/ai/summary";
import { STORES } from "@/lib/affiliate/stores";
import { SKIN_TYPES } from "@/lib/catalog/attributes";
import { CATEGORY_LABELS } from "@/lib/catalog/obf";
import { getProductBySlug } from "@/lib/catalog/queries";
import { MIN_REVIEWS_FOR_SUMMARY } from "@/lib/env";
import { badgeName } from "@/lib/reviews/badges";
import { Icon } from "@/components/Icon";

/** Pagine generate alla prima visita e rigenerate ogni ora (o subito dopo una moderazione). */
export const revalidate = 3600;
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata(props: PageProps<"/prodotto/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const data = await getProductBySlug(slug);
  if (!data) return { title: "Prodotto non trovato" };
  const { product, stats, summary } = data;
  const nome = [product.brand?.nome, product.nome].filter(Boolean).join(" ");
  const description = summary?.pro[0]
    ? `Pro: ${summary.pro.map((p) => p.testo).join(", ")}. Contro: ${summary.contro.map((p) => p.testo).join(", ") || "nessuno segnalato"}.`
    : stats.total
      ? `${stats.total} recensioni reali, ${stats.verified} con acquisto verificato.`
      : `Ingredienti e recensioni verificate di ${nome}.`;
  return {
    title: `${nome}: recensioni reali, pro e contro`,
    description: description.slice(0, 160),
    alternates: { canonical: `/prodotto/${product.slug}` },
    openGraph: {
      title: nome,
      description,
      images: product.immagineUrl?.startsWith("http") ? [{ url: product.immagineUrl }] : undefined,
    },
  };
}

function PointList({ title, points, tone }: { title: string; points: SummaryPoint[]; tone: "pro" | "contro" | "difetti" }) {
  const color = tone === "pro" ? "text-accent" : tone === "contro" ? "text-red-600 dark:text-red-400" : "text-warn";
  return (
    <div>
      <h3 className={`mb-2 text-sm font-semibold ${color}`}>{title}</h3>
      {points.length ? (
        <ul className="space-y-1.5 text-sm">
          {points.map((p) => (
            <li key={p.testo} className="flex gap-2">
              <span aria-hidden className={color}>
                {tone === "pro" ? "+" : "−"}
              </span>
              <span>
                {p.testo} <span className="text-muted">({p.n})</span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">Nessuno segnalato</p>
      )}
    </div>
  );
}

export default async function ProductPage(props: PageProps<"/prodotto/[slug]">) {
  const { slug } = await props.params;
  const data = await getProductBySlug(slug);
  if (!data) notFound();
  const { product, reviews, stats, summary, counterfeitWarning } = data;
  const nome = [product.brand?.nome, product.nome].filter(Boolean).join(" ");
  const voto = stats.votoReale ?? stats.votoMedio;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.nome,
    gtin13: product.ean?.length === 13 ? product.ean : undefined,
    image: product.immagineUrl?.startsWith("http") ? product.immagineUrl : undefined,
    brand: product.brand ? { "@type": "Brand", name: product.brand.nome } : undefined,
    aggregateRating:
      stats.total && stats.votoMedio
        ? { "@type": "AggregateRating", ratingValue: stats.votoMedio.toFixed(1), reviewCount: stats.total }
        : undefined,
  };

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <section className="flex flex-col gap-5 sm:flex-row">
        <ProductImage src={product.immagineUrl} alt={nome} size={180} priority className="self-center sm:self-start" />
        <div className="flex-1">
          {product.brand && (
            <Link href={`/brand/${product.brand.slug}`} className="text-sm font-medium uppercase tracking-wide text-muted hover:underline">
              {product.brand.nome}
            </Link>
          )}
          <h1 className="text-2xl font-semibold leading-tight">{product.nome}</h1>

          <div className="mt-3">
            {voto != null ? (
              <div className="flex flex-wrap items-center gap-2">
                <Stars value={voto} size="text-xl" />
                <span className="text-lg font-semibold">{voto.toFixed(1)}</span>
                <span className="text-sm text-muted">
                  {stats.votoReale != null
                    ? `voto reale da ${stats.verified} acquisti verificati · ${stats.total} recensioni totali`
                    : `${stats.total} recensioni · ${stats.verified} verificate`}
                </span>
              </div>
            ) : (
              <p className="text-sm text-muted">Ancora nessuna recensione approvata.</p>
            )}
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
            {product.categoria && (
              <span className="rounded-full bg-border/60 px-2.5 py-1">{CATEGORY_LABELS[product.categoria] ?? product.categoria}</span>
            )}
            {product.tags.map((t) => (
              <Link key={t} href={`/cerca?pelle=${t}`} className="rounded-full bg-accent-soft px-2.5 py-1 text-accent">
                {SKIN_TYPES[t as keyof typeof SKIN_TYPES] ?? t}
              </Link>
            ))}
            {product.senzaProfumo === true && (
              <span className="rounded-full bg-accent-soft px-2.5 py-1 text-accent">Senza profumo</span>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/prodotto/${product.slug}/recensisci`} className="btn-primary">
              Scrivi una recensione
            </Link>
            <ShareButton title={nome} text={summary?.pro[0] ? `Pro: ${summary.pro[0].testo}` : "Recensioni reali su SoS Beauty Skin"} />
          </div>
        </div>
      </section>

      {counterfeitWarning && (
        <div role="alert" className="mt-6 rounded-2xl border border-warn/40 bg-warn-soft p-4 text-sm">
          <strong className="text-warn">Attenzione: </strong>
          alcune recensioni recenti segnalano prodotti non originali o confezioni diverse. Acquista solo dal sito
          ufficiale del brand o da negozi autorizzati.
        </div>
      )}

      <section aria-labelledby="riassunto" className="card mt-6 p-5">
        <h2 id="riassunto" className="text-lg font-semibold">
          In sintesi
        </h2>
        {summary ? (
          <>
            <div className="mt-4 grid gap-5 sm:grid-cols-3">
              <PointList title="Pro" points={summary.pro} tone="pro" />
              <PointList title="Contro" points={summary.contro} tone="contro" />
              <PointList title="Difetti dopo mesi d'uso" points={summary.difetti} tone="difetti" />
            </div>
            <p className="mt-4 text-xs text-muted">
              Riassunto generato dall&apos;IA a partire da {summary.nRecensioni} recensioni approvate. Tra parentesi il
              numero di recensioni che riportano ogni punto.
            </p>
          </>
        ) : stats.total >= MIN_REVIEWS_FOR_SUMMARY ? (
          <p className="mt-2 text-sm text-muted">Il riassunto delle {stats.total} recensioni è in preparazione.</p>
        ) : (
          <p className="mt-2 text-sm text-muted">
            Servono almeno {MIN_REVIEWS_FOR_SUMMARY} recensioni approvate per un riassunto affidabile (ora:{" "}
            {stats.total}). Non generiamo mai schede senza recensioni reali.
          </p>
        )}
      </section>

      <section aria-labelledby="negozi" className="mt-6">
        <h2 id="negozi" className="mb-3 text-lg font-semibold">
          Dove comprarlo
        </h2>
        {product.offers.length > 0 && (
          <ul className="mb-3 space-y-2">
            {product.offers.map((o) => (
              <li key={o.id}>
                <a
                  href={`/vai/${product.id}?offerta=${o.id}`}
                  rel="sponsored nofollow noopener"
                  target="_blank"
                  className="card flex items-center justify-between p-3 hover:shadow-md"
                >
                  <span className="font-medium">{o.negozio}</span>
                  <span>{o.prezzo != null ? `${Number(o.prezzo).toFixed(2)} €` : "Vedi prezzo"} <Icon name="arrowRight" className="ml-1 h-4 w-4 align-[-3px]" /></span>
                </a>
              </li>
            ))}
          </ul>
        )}
        <p className="mb-2 text-sm text-muted">Cerca nei negozi ufficiali e nelle catene certificate:</p>
        <div className="flex flex-wrap gap-2">
          {STORES.map((s) => (
            <a
              key={s.id}
              href={`/vai/${product.id}?negozio=${s.id}`}
              rel="sponsored nofollow noopener"
              target="_blank"
              className="btn-secondary"
            >
              {s.nome}
            </a>
          ))}
          {product.brand?.sitoUfficiale && (
            <a href={product.brand.sitoUfficiale} rel="noopener" target="_blank" className="btn-secondary">
              Sito ufficiale {product.brand.nome}
            </a>
          )}
        </div>
      </section>

      <section aria-labelledby="recensioni" className="mt-8">
        <h2 id="recensioni" className="mb-3 text-lg font-semibold">
          Recensioni ({stats.total})
        </h2>
        {reviews.length === 0 && (
          <p className="text-sm text-muted">
            Nessuna recensione ancora.{" "}
            <Link href={`/prodotto/${product.slug}/recensisci`} className="text-accent underline">
              Scrivi la prima
            </Link>
            .
          </p>
        )}
        <ul className="space-y-3">
          {reviews.map((r) => (
            <li key={r.id} className="card p-4">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <Stars value={r.voto} size="text-sm" />
                <span className="font-medium">{r.user.nome ?? "Utente"}</span>
                {r.verificata && (
                  <span className="rounded-full bg-ok-soft px-2 py-0.5 text-xs font-medium text-ok">
                    <Icon name="verified" className="mr-1 h-3.5 w-3.5 align-[-2px]" />
                    Acquisto verificato
                  </span>
                )}
                {r.mesiUtilizzo != null && <span className="text-muted">· usato per {r.mesiUtilizzo} mesi</span>}
                <span className="ml-auto text-xs text-muted">{r.creatoIl.toLocaleDateString("it-IT")}</span>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm">{r.testo}</p>
              {(r.pro || r.contro) && (
                <dl className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
                  {r.pro && (
                    <div>
                      <dt className="inline font-medium text-accent">Pro: </dt>
                      <dd className="inline">{r.pro}</dd>
                    </div>
                  )}
                  {r.contro && (
                    <div>
                      <dt className="inline font-medium text-red-600 dark:text-red-400">Contro: </dt>
                      <dd className="inline">{r.contro}</dd>
                    </div>
                  )}
                </dl>
              )}
              {r.user.badge.length > 0 && (
                <p className="mt-2 text-xs text-muted">{r.user.badge.map(badgeName).join(" · ")}</p>
              )}
            </li>
          ))}
        </ul>
      </section>

      {product.ingredienti && (
        <section aria-labelledby="ingredienti" className="mt-8">
          <h2 id="ingredienti" className="mb-2 text-lg font-semibold">
            Ingredienti
          </h2>
          <p className="text-sm leading-relaxed text-muted">{product.ingredienti}</p>
        </section>
      )}

      {product.ean && <p className="mt-8 text-xs text-muted">EAN {product.ean}</p>}
    </main>
  );
}
