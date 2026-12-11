import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductImage } from "@/components/ProductImage";
import { ZoomableImage } from "@/components/ImageZoom";
import { FavoriteButton } from "@/components/FavoriteButton";
import { ShareButton } from "@/components/ShareButton";
import { Stars } from "@/components/Stars";
import type { SummaryPoint } from "@/lib/ai/summary";
import { storeName } from "@/lib/search/search";
import { SKIN_TYPES } from "@/lib/catalog/attributes";
import { CATEGORY_LABELS } from "@/lib/catalog/obf";
import { productType } from "@/lib/catalog/product-type";
import { getProductBySlug, getSimilarProducts } from "@/lib/catalog/queries";
import { explainIngredients } from "@/lib/catalog/ingredients";
import { ProductCard } from "@/components/ProductCard";
import { MIN_REVIEWS_FOR_SUMMARY } from "@/lib/env";
import { badgeName } from "@/lib/reviews/badges";
import { Icon, StarIcon } from "@/components/Icon";

/** Pagine generate alla prima visita e rigenerate ogni ora (o subito dopo una moderazione). */
export const revalidate = 3600;
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata(props: PageProps<"/[lang]/prodotto/[slug]">): Promise<Metadata> {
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

const TONES = {
  pro: { color: "text-ok", bg: "bg-ok-soft", icon: "plus" },
  contro: { color: "text-accent", bg: "bg-accent-soft", icon: "minus" },
  difetti: { color: "text-warn", bg: "bg-warn-soft", icon: "alert" },
} as const;

function PointList({
  title,
  points,
  tone,
}: {
  title: string;
  points: SummaryPoint[];
  tone: keyof typeof TONES;
}) {
  const t = TONES[tone];
  return (
    <div>
      <h3 className={`mb-3 text-xs font-semibold uppercase tracking-[0.12em] ${t.color}`}>
        {title}
      </h3>
      {points.length ? (
        <ul className="space-y-2.5 text-sm">
          {points.map((p) => (
            <li key={p.testo} className="flex gap-2.5">
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${t.bg} ${t.color}`}
              >
                <Icon name={t.icon} className="h-3 w-3" />
              </span>
              <span>
                {p.testo} <span className="text-muted">· {p.n}</span>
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

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export default async function ProductPage(props: PageProps<"/[lang]/prodotto/[slug]">) {
  const { slug } = await props.params;
  const data = await getProductBySlug(slug);
  if (!data) notFound();
  const { product, reviews, stats, summary, counterfeitWarning } = data;
  const nome = [product.brand?.nome, product.nome].filter(Boolean).join(" ");
  const voto = stats.votoReale ?? stats.votoMedio;
  const descrizione = product.descrizioneIt ?? product.descrizione;
  const spiegati = explainIngredients(product.ingredienti);
  const simili = await getSimilarProducts(product);
  const reviewHref = `/prodotto/${product.slug}/recensisci`;
  // Pagina del prodotto da cui l'abbiamo importato (sito della marca o rivenditore): link diretto, mai una ricerca
  const sourceLink =
    product.fonteUrl &&
    (product.fonte === "sito_brand" || product.fonte === "rivenditore") &&
    // Se la stessa pagina è già tra le offerte (con il prezzo), non la ripetiamo
    !product.offers.some((o) => o.url === product.fonteUrl)
      ? product.fonte === "sito_brand"
        ? `Sito ufficiale ${product.brand?.nome ?? storeName(product.fonteUrl)}`
        : storeName(product.fonteUrl)
      : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.nome,
    gtin13: product.ean?.length === 13 ? product.ean : undefined,
    image: product.immagineUrl?.startsWith("http") ? product.immagineUrl : undefined,
    brand: product.brand ? { "@type": "Brand", name: product.brand.nome } : undefined,
    aggregateRating:
      stats.total && stats.votoMedio
        ? {
            "@type": "AggregateRating",
            ratingValue: stats.votoMedio.toFixed(1),
            reviewCount: stats.total,
          }
        : undefined,
  };

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <section className="grid gap-6 sm:grid-cols-[280px_1fr] sm:gap-10">
        <div className="card flex items-center justify-center bg-white p-6 dark:bg-surface">
          <ZoomableImage src={product.immagineUrl} alt={nome}>
            <ProductImage src={product.immagineUrl} alt={nome} size={220} priority />
          </ZoomableImage>
        </div>
        <div className="flex flex-col">
          {product.brand && (
            <Link href={`/brand/${product.brand.slug}`} className="eyebrow w-fit hover:text-accent">
              {product.brand.nome.replace(/-/g, " ")}
            </Link>
          )}
          <h1 className="mt-2 text-3xl leading-tight font-medium sm:text-4xl">{product.nome}</h1>

          <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
            {(product.categoria || productType(product.nome)) && (
              <span className="rounded-full border border-border px-2.5 py-1 text-muted">
                {productType(product.nome) ??
                  CATEGORY_LABELS[product.categoria!] ??
                  product.categoria}
              </span>
            )}
            {product.tags.map((t) => (
              <Link
                key={t}
                href={`/cerca?pelle=${t}`}
                className="rounded-full bg-accent-soft px-2.5 py-1 text-accent"
              >
                {SKIN_TYPES[t as keyof typeof SKIN_TYPES] ?? t}
              </Link>
            ))}
            {product.senzaProfumo === true && (
              <span className="rounded-full bg-accent-soft px-2.5 py-1 text-accent">
                Senza profumo
              </span>
            )}
          </div>

          <div className="card mt-5 p-4">
            {voto != null ? (
              <div className="flex items-center gap-4">
                <span className="font-display text-5xl leading-none">{voto.toFixed(1)}</span>
                <div>
                  <Stars value={voto} size="text-lg" />
                  <p className="mt-1 text-sm text-muted">
                    {stats.votoReale != null ? (
                      <>
                        <span className="font-medium text-ok">
                          {stats.verified} acquisti verificati
                        </span>{" "}
                        · {stats.total} recensioni
                      </>
                    ) : (
                      `${stats.total} recensioni · ${stats.verified} verificate`
                    )}
                  </p>
                  {stats.ricompra != null && (
                    <p className="mt-1 text-sm font-medium">{stats.ricompra}% lo ricomprerebbe</p>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted">
                Ancora nessuna recensione qui. Se l&apos;hai usato, la tua sarà la prima.
              </p>
            )}
            {product.recensioniEsterne != null && product.fonteUrl && (
              // Dato del negozio, non nostro: lo diciamo e rimandiamo alla pagina esatta
              <p className="mt-3 border-t border-border pt-3 text-sm text-muted">
                Sul negozio:{" "}
                {product.votoEsterno != null && (
                  <>
                    <span className="text-amber-500">★</span>{" "}
                    <span className="font-medium text-foreground">
                      {product.votoEsterno.toLocaleString("it-IT")}
                    </span>{" "}
                    ·{" "}
                  </>
                )}
                {product.recensioniEsterne.toLocaleString("it-IT")} recensioni su{" "}
                {storeName(product.fonteUrl)}{" "}
                <a
                  href={`/vai/${product.id}?fonte=1`}
                  rel="sponsored nofollow noopener"
                  target="_blank"
                  className="font-medium text-accent underline-offset-2 hover:underline"
                >
                  Leggile
                </a>
              </p>
            )}
          </div>

          {/* Recensione veloce: un tocco sulla stella apre il modulo con il voto già scelto */}
          <div className="mt-4 flex items-center gap-3">
            <span className="text-sm text-muted">Lo hai provato?</span>
            <div className="flex">
              {[1, 2, 3, 4, 5].map((n) => (
                <Link
                  key={n}
                  href={`${reviewHref}?voto=${n}`}
                  aria-label={`Dai ${n} ${n === 1 ? "stella" : "stelle"}`}
                  className="group/star rounded p-0.5"
                >
                  <StarIcon fill={0} className="h-7 w-7 transition-transform group-hover/star:scale-110" />
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={reviewHref} className="btn-primary flex-1 sm:flex-none">
              <Icon name="pen" /> Scrivi una recensione
            </Link>
            <FavoriteButton productId={product.id} />
            <ShareButton
              title={nome}
              text={
                summary?.pro[0]
                  ? `Pro: ${summary.pro[0].testo}`
                  : "Recensioni reali su SoS Beauty Skin"
              }
            />
          </div>
        </div>
      </section>

      {counterfeitWarning && (
        <div
          role="alert"
          className="mt-8 flex gap-3 rounded-2xl border border-warn/40 bg-warn-soft p-4 text-sm"
        >
          <Icon name="alert" className="mt-0.5 h-5 w-5 text-warn" />
          <p>
            <strong className="text-warn">Attenzione: </strong>
            alcune recensioni recenti segnalano prodotti non originali o confezioni diverse.
            Acquista solo dal sito ufficiale del brand o da negozi autorizzati.
          </p>
        </div>
      )}

      {/* Senza recensioni il riquadro ripeterebbe solo "nessuna recensione": lo mostriamo dalla prima */}
      {stats.total > 0 && (
        <section aria-labelledby="riassunto" className="card mt-10 p-5 sm:p-6">
          <h2 id="riassunto" className="text-2xl font-medium">
            In sintesi
          </h2>
          {summary ? (
            <>
              <div className="mt-5 grid gap-6 sm:grid-cols-3">
                <PointList title="Pro" points={summary.pro} tone="pro" />
                <PointList title="Contro" points={summary.contro} tone="contro" />
                <PointList
                  title="Difetti dopo mesi d'uso"
                  points={summary.difetti}
                  tone="difetti"
                />
              </div>
              <p className="mt-5 border-t border-border pt-4 text-xs text-muted">
                Riassunto generato dall&apos;IA da {summary.nRecensioni} recensioni approvate. Il
                numero indica quante recensioni riportano ogni punto.
              </p>
            </>
          ) : stats.total >= MIN_REVIEWS_FOR_SUMMARY ? (
            <p className="mt-2 text-sm text-muted">
              Il riassunto delle {stats.total} recensioni è in preparazione.
            </p>
          ) : (
            <p className="mt-2 text-sm text-muted">
              Il riassunto compare dopo {MIN_REVIEWS_FOR_SUMMARY} recensioni approvate (ora{" "}
              {stats.total}). Non generiamo mai schede senza recensioni reali.
            </p>
          )}
        </section>
      )}

      <section aria-labelledby="recensioni" className="mt-10">
        <div className="flex items-end justify-between gap-4">
          <h2 id="recensioni" className="text-2xl font-medium">
            Recensioni <span className="text-muted">({stats.total})</span>
          </h2>
          {reviews.length > 0 && (
            <Link href={reviewHref} className="text-sm text-accent">
              Scrivi la tua
            </Link>
          )}
        </div>
        {reviews.length === 0 && (
          <div className="card mt-4 flex flex-col items-center p-8 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
              <Icon name="pen" className="h-5 w-5" />
            </span>
            <p className="mt-3 font-medium">Nessuna recensione ancora</p>
            <p className="mt-1 max-w-sm text-sm text-muted">
              Racconta com&apos;è andata dopo qualche settimana d&apos;uso: con lo scontrino la
              recensione diventa verificata.
            </p>
            <Link href={reviewHref} className="btn-primary mt-4">
              Scrivi la prima
            </Link>
          </div>
        )}
        <ul className="mt-4 space-y-3">
          {reviews.map((r) => {
            const autore = r.user.nome ?? "Utente";
            return (
              <li key={r.id} className="card p-5">
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent"
                  >
                    {initials(autore)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{autore}</p>
                    <p className="text-xs text-muted">
                      {r.creatoIl.toLocaleDateString("it-IT", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                      {r.mesiUtilizzo != null && ` · usato per ${r.mesiUtilizzo} mesi`}
                      {r.ricomprerei != null && (r.ricomprerei ? " · lo ricomprerebbe" : " · non lo ricomprerebbe")}
                    </p>
                  </div>
                  <Stars value={r.voto} size="text-sm" />
                </div>
                {r.verificata && (
                  <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-ok-soft px-2.5 py-0.5 text-xs font-medium text-ok">
                    <Icon name="verified" className="h-3.5 w-3.5" />
                    Acquisto verificato
                  </span>
                )}
                {r.testo && <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">{r.testo}</p>}
                {(r.pro || r.contro) && (
                  <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                    {r.pro && (
                      <div className="rounded-xl bg-ok-soft/60 p-3">
                        <dt className="text-xs font-semibold uppercase tracking-wide text-ok">
                          Pro
                        </dt>
                        <dd className="mt-1">{r.pro}</dd>
                      </div>
                    )}
                    {r.contro && (
                      <div className="rounded-xl bg-accent-soft/60 p-3">
                        <dt className="text-xs font-semibold uppercase tracking-wide text-accent">
                          Contro
                        </dt>
                        <dd className="mt-1">{r.contro}</dd>
                      </div>
                    )}
                  </dl>
                )}
                {r.user.badge.length > 0 && (
                  <p className="mt-3 text-xs text-muted">
                    {r.user.badge.map(badgeName).join(" · ")}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="negozi" className="mt-10">
        <h2 id="negozi" className="text-2xl font-medium">
          Dove comprarlo
        </h2>
        {product.offers.length === 0 && !sourceLink && (
          <p className="mt-3 text-sm text-muted">
            Non abbiamo ancora un link diretto a questo prodotto in un negozio.
          </p>
        )}
        {(product.offers.length > 0 || sourceLink) && (
          <ul className="mt-4 space-y-2">
            {/* Solo pagine del prodotto esatto, mai ricerche generiche che possono dare zero risultati */}
            {sourceLink && (
              <li>
                <a
                  href={`/vai/${product.id}?fonte=1`}
                  rel="sponsored nofollow noopener"
                  target="_blank"
                  className="card flex items-center justify-between p-4 transition-shadow hover:shadow-md"
                >
                  <span className="font-medium">{sourceLink}</span>
                  <span className="flex items-center gap-1 font-medium">
                    Vedi prodotto
                    <Icon name="arrowRight" className="h-4 w-4 text-muted" />
                  </span>
                </a>
              </li>
            )}
            {product.offers.map((o) => (
              <li key={o.id}>
                <a
                  href={`/vai/${product.id}?offerta=${o.id}`}
                  rel="sponsored nofollow noopener"
                  target="_blank"
                  className="card flex items-center justify-between p-4 transition-shadow hover:shadow-md"
                >
                  <span className="font-medium">{o.negozio}</span>
                  <span className="flex items-center gap-1 font-medium">
                    {o.prezzo != null ? Number(o.prezzo).toLocaleString("it-IT", { style: "currency", currency: "EUR" }) : "Vedi prezzo"}
                    <Icon name="arrowRight" className="h-4 w-4 text-muted" />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      {descrizione && (
        <details className="card group mt-10 p-5" open>
          <summary className="flex cursor-pointer list-none items-center justify-between">
            <h2 className="text-2xl font-medium">Descrizione</h2>
            <Icon
              name="chevronDown"
              className="h-5 w-5 text-muted transition-transform group-open:rotate-180"
            />
          </summary>
          {/* Testo del produttore o del negozio, spesso in inglese: lo diciamo */}
          <p className="mt-1 text-xs text-muted">
            {product.descrizioneIt
              ? "Dal produttore, tradotta automaticamente in italiano."
              : "Dal produttore, come pubblicato sul sito di origine."}
          </p>
          <div className="mt-3 space-y-1.5 text-sm leading-relaxed">
            {descrizione.split("\n").map((line, i) =>
              /:$/.test(line) ? (
                <p key={i} className="pt-2 font-medium">
                  {line.replace(/:$/, "")}
                </p>
              ) : (
                <p key={i} className="text-muted">
                  {line}
                </p>
              ),
            )}
          </div>
        </details>
      )}

      {product.ingredienti && (
        <details className="card group mt-10 p-5">
          <summary className="flex cursor-pointer list-none items-center justify-between">
            <h2 className="text-2xl font-medium">Ingredienti</h2>
            <Icon
              name="chevronDown"
              className="h-5 w-5 text-muted transition-transform group-open:rotate-180"
            />
          </summary>
          <p className="mt-4 text-sm leading-relaxed text-muted">{product.ingredienti}</p>
        </details>
      )}

      {spiegati.length > 0 && (
        <section aria-labelledby="ingredienti-spiegati" className="card mt-6 p-5 sm:p-6">
          <h2 id="ingredienti-spiegati" className="text-2xl font-medium">
            Ingredienti spiegati
          </h2>
          <p className="mt-1 text-xs text-muted">
            Cosa fanno di solito gli ingredienti più noti di questa formula. Non è un parere medico.
          </p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {spiegati.map((i) => (
              <li key={i.nome} className="text-sm">
                <span className={i.tipo === "attenzione" ? "font-medium text-amber-700" : "font-medium"}>
                  {i.tipo === "attenzione" ? "⚠ " : "✓ "}
                  {i.nome}
                </span>
                <span className="block text-muted">{i.spiegazione}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {simili.length > 0 && (
        <section aria-labelledby="simili" className="mt-10">
          <h2 id="simili" className="text-2xl font-medium">
            Prodotti simili
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {simili.map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        </section>
      )}

      <p className="mt-8 text-xs text-muted">
        {product.ean && <>EAN {product.ean} · </>}
        {product.fonte === "sito_brand" && product.fonteUrl ? (
          <>
            Dati e foto dal{" "}
            <a
              className="underline"
              href={product.fonteUrl}
              rel="noopener nofollow"
              target="_blank"
            >
              sito ufficiale {product.brand?.nome ?? "della marca"}
            </a>
          </>
        ) : product.fonte === "obf" ? (
          <>
            Dati da{" "}
            <a className="underline" href="https://world.openbeautyfacts.org" rel="noopener">
              Open Beauty Facts
            </a>{" "}
            (ODbL)
          </>
        ) : (
          "Aggiunto dalla community"
        )}
      </p>
    </main>
  );
}
