import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { SearchBox } from "@/components/SearchBox";
import { skinTypeEntries } from "@/lib/i18n/labels";
import { getI18n } from "@/lib/i18n/server";
import type { T } from "@/lib/i18n/locales";
import { searchProducts } from "@/lib/search/search";
import { Icon, type IconName } from "@/components/Icon";

export const dynamic = "force-dynamic";

const promises = (t: T): { icon: IconName; title: string; text: string }[] => [
  {
    icon: "receipt",
    title: t("Acquisto verificato", "Verified purchase"),
    text: t("Lo scontrino conferma che il prodotto è stato comprato davvero.", "The receipt confirms the product was really bought."),
  },
  {
    icon: "clock",
    title: t("Dopo mesi d'uso", "After months of use"),
    text: t(
      "Pro, contro e difetti emersi col tempo, non solo la prima impressione.",
      "Pros, cons and flaws that show up over time, not just first impressions.",
    ),
  },
  {
    icon: "ban",
    title: t("Zero sponsor", "Zero sponsors"),
    text: t("Nessun brand paga per comparire o per alzare un voto.", "No brand pays to be featured or to boost a rating."),
  },
];

export default async function Home(props: PageProps<"/[lang]">) {
  const sp = await props.searchParams;
  const { t, p: path, lang } = await getI18n();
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
          {t(
            "Il tuo account e tutti i tuoi dati sono stati eliminati.",
            "Your account and all your data have been deleted.",
          )}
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
            <Icon name="verified" className="h-3.5 w-3.5" /> {t("Recensioni con scontrino", "Reviews with receipts")}
          </span>
          <h1 className="mt-5 max-w-2xl text-4xl leading-[1.1] font-medium sm:text-6xl">
            {t("La skincare raccontata da chi l'ha ", "Skincare reviewed by people who ")}
            <em className="text-accent">{t("comprata davvero", "actually bought it")}</em>.
          </h1>
          <p className="mt-4 max-w-xl text-base text-muted sm:text-lg">
            {t(
              "Cerca un prodotto o inquadralo con la fotocamera: trovi voti verificati, pro e contro e difetti emersi dopo mesi di utilizzo.",
              "Search for a product or point your camera at it: you'll find verified ratings, pros and cons, and flaws that show up after months of use.",
            )}
          </p>
          <div className="mt-6 flex max-w-2xl flex-col gap-3 sm:mt-8 sm:flex-row">
            <SearchBox />
            <Link href={path("/scansiona")} className="btn-secondary !py-3 sm:shrink-0">
              <Icon name="scan" /> {t("Scansiona", "Scan")}
            </Link>
          </div>
        </div>
      </section>

      <section aria-label={t("Come funziona", "How it works")} className="mb-10 grid gap-3 sm:mb-14 sm:grid-cols-3">
        {promises(t).map((p) => (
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
          {t("Per il tuo tipo di pelle", "For your skin type")}
        </h2>
        <div className="mt-4 -mx-4 flex gap-2 overflow-x-auto chip-scroll px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {skinTypeEntries(lang).map(([id, label]) => (
            <Link key={id} href={path(`/cerca?pelle=${id}`)} className="btn-secondary shrink-0 rounded-full">
              {label}
            </Link>
          ))}
          <Link href={path("/cerca?senzaProfumo=1")} className="btn-secondary shrink-0 rounded-full">
            {t("Senza profumo", "Fragrance-free")}
          </Link>
        </div>
      </section>

      {trending.length > 0 && (
        <section aria-labelledby="tendenze" className="mb-14">
          <div className="flex items-end justify-between gap-4">
            <h2 id="tendenze" className="text-2xl font-medium">
              {t("Di tendenza", "Trending")}
            </h2>
            <Link href={path("/tendenze")} className="inline-flex items-center gap-1 text-sm text-accent">
              {t("Vedi la classifica", "See the ranking")} <Icon name="arrowRight" className="h-3.5 w-3.5" />
            </Link>
          </div>
          <p className="mt-1 text-sm text-muted">{t("I più recensiti sui negozi online.", "The most reviewed in online shops.")}</p>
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
              {hasReviews ? t("I più amati", "Most loved") : t("Dal catalogo", "From the catalogue")}
            </h2>
            <Link href={path("/cerca?ordina=voto")} className="inline-flex items-center gap-1 text-sm text-accent">
              {t("Vedi tutti", "See all")} <Icon name="arrowRight" className="h-3.5 w-3.5" />
            </Link>
          </div>
          <p className="mt-1 text-sm text-muted">
            {hasReviews
              ? t("Voto medio più alto tra le recensioni verificate.", "Highest average rating among verified reviews.")
              : t(
                  "Ancora poche recensioni: scrivi la prima su un prodotto che usi.",
                  "Not many reviews yet: write the first one for a product you use.",
                )}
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
