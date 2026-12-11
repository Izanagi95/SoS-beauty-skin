import type { Metadata } from "next";
import Link from "next/link";
import { ProductImage } from "@/components/ProductImage";
import { Stars } from "@/components/Stars";
import { setSkinType } from "@/lib/favorites/actions";
import { signOut } from "@/lib/auth/actions";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { BADGES, POINTS } from "@/lib/reviews/badges";
import { DeleteAccount } from "./DeleteAccount";
import { Icon } from "@/components/Icon";
import { getI18n } from "@/lib/i18n/server";
import { skinTypeEntries } from "@/lib/i18n/labels";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("Il mio profilo", "My profile"), robots: { index: false } };
}

const STATO = {
  in_attesa: { label: "In moderazione", en: "Under review", cls: "bg-warn-soft text-warn" },
  approvata: { label: "Pubblicata", en: "Published", cls: "bg-ok-soft text-ok" },
  rifiutata: { label: "Non pubblicata", en: "Not published", cls: "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300" },
} as const;

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="mb-6 flex items-start gap-2 rounded-xl bg-ok-soft p-3 text-sm text-ok">
      <Icon name="check" className="mt-0.5" /> {children}
    </p>
  );
}

export default async function ProfilePage(props: PageProps<"/[lang]/profilo">) {
  const sp = await props.searchParams;
  const { t, p, lang } = await getI18n();
  const user = await requireUser("/profilo");
  const [profile, reviews, products, preferiti] = await Promise.all([
    prisma.profile.findUniqueOrThrow({ where: { userId: user.id } }),
    prisma.review.findMany({
      where: { userId: user.id },
      orderBy: { creatoIl: "desc" },
      include: { product: { select: { nome: true, slug: true } }, receipt: { select: { esito: true } } },
    }),
    prisma.product.findMany({ where: { creatoDa: user.id }, orderBy: { creatoIl: "desc" } }),
    prisma.favorite.findMany({
      where: { userId: user.id, product: { stato: "approvata" } },
      orderBy: { creatoIl: "desc" },
      include: {
        product: { select: { nome: true, slug: true, immagineUrl: true, brand: { select: { nome: true } } } },
      },
    }),
  ]);
  const nome = profile.nome ?? "";
  const verificate = reviews.filter((r) => r.verificata).length;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:py-10">
      {sp.inviata && <Notice>
          {t(
            "Grazie! La recensione è in moderazione e sarà pubblicata dopo la verifica.",
            "Thank you! Your review is being moderated and will be published once it's checked.",
          )}
        </Notice>}
      {sp.prodotto && <Notice>{t("Grazie! Il prodotto sarà pubblicato dopo la verifica.", "Thank you! The product will be published once it's checked.")}</Notice>}

      <div className="flex items-center gap-4">
        <span
          aria-hidden
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-accent-soft font-display text-xl text-accent"
        >
          {nome.charAt(0).toUpperCase() || "?"}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl leading-tight font-medium break-words sm:text-3xl">{t("Ciao", "Hi")} {nome}</h1>
          <p className="truncate text-sm text-muted">{user.email}</p>
        </div>
        <form action={signOut}>
          <button className="btn-secondary">{t("Esci", "Sign out")}</button>
        </form>
      </div>

      <section aria-label={t("I tuoi numeri", "Your numbers")} className="mt-8 grid grid-cols-3 gap-3">
        {[
          { n: profile.punti, label: t("punti", "points") },
          {
            n: reviews.length,
            label: reviews.length === 1 ? t("recensione", "review") : t("recensioni", "reviews"),
          },
          { n: verificate, label: t("verificate", "verified") },
        ].map((s) => (
          <div key={s.label} className="card p-4 text-center">
            <p className="font-display text-3xl text-accent">{s.n}</p>
            <p className="mt-0.5 text-xs text-muted">{s.label}</p>
          </div>
        ))}
      </section>

      <section aria-labelledby="badge" className="card mt-3 p-5">
        <h2 id="badge" className="text-lg font-medium">
          Badge
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {BADGES.map((b) => {
            const has = profile.badge.includes(b.id);
            return (
              <li
                key={b.id}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${has ? "bg-accent-soft text-accent" : "border border-dashed border-border text-muted"}`}
              >
                <Icon name="award" className="h-3.5 w-3.5" />
                {t(b.nome, b.en)}
                <span className="sr-only">{has ? t("(ottenuto)", "(earned)") : t("(da sbloccare)", "(locked)")}</span>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-xs text-muted">
          +{POINTS.recensioneApprovata} {t("punti per recensione pubblicata", "points per published review")} · +
          {POINTS.scontrinoVerificato} {t("per scontrino verificato", "per verified receipt")} · +
          {POINTS.prodottoApprovato} {t("per prodotto aggiunto", "per product added")}
        </p>
      </section>

      <section aria-labelledby="pelle" className="card mt-3 p-5">
        <h2 id="pelle" className="text-lg font-medium">
          {t("La mia pelle", "My skin")}
        </h2>
        <p className="mt-1 text-sm text-muted">
          {t(
            'Ricerca e prodotti di tendenza partono già filtrati per il tuo tipo di pelle. Puoi sempre scegliere "Tutte le pelli".',
            'Search and trending products start already filtered for your skin type. You can always choose "All skin types".',
          )}
        </p>
        <form action={setSkinType} className="mt-3 flex flex-wrap gap-2">
          {[["", t("Non indicato", "Not set")] as const, ...skinTypeEntries(lang)].map(([id, label]) => {
            const active = (profile.tipoPelle ?? "") === id;
            return (
              <button
                key={id || "nessuno"}
                name="tipoPelle"
                value={id}
                aria-pressed={active}
                className={`rounded-full px-3.5 py-1.5 text-sm ${active ? "bg-accent text-white dark:text-stone-950" : "border border-border hover:bg-surface"}`}
              >
                {label}
              </button>
            );
          })}
        </form>
      </section>

      <section aria-labelledby="preferiti" className="mt-10">
        <h2 id="preferiti" className="text-2xl font-medium">
          {t("I miei preferiti", "My favourites")}
        </h2>
        {preferiti.length === 0 ? (
          <p className="card mt-4 flex items-center gap-3 p-5 text-sm text-muted">
            <Icon name="heart" className="h-5 w-5 text-accent" />
            {t(
              'Tocca "Salva" nella scheda di un prodotto per ritrovarlo qui.',
              'Tap "Save" on a product page to find it here.',
            )}
          </p>
        ) : (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {preferiti.map(({ product: prod, productId }) => (
              <li key={productId}>
                <Link
                  href={p(`/prodotto/${prod.slug}`)}
                  className="card flex items-center gap-3 p-3 text-sm transition-shadow hover:shadow-md"
                >
                  <ProductImage src={prod.immagineUrl} alt="" size={56} />
                  <span className="min-w-0">
                    {prod.brand && (
                      <span className="block truncate text-xs uppercase tracking-wide text-muted">{prod.brand.nome}</span>
                    )}
                    <span className="line-clamp-2 font-medium">{prod.nome}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="mie" className="mt-10">
        <h2 id="mie" className="text-2xl font-medium">
          {t("Le mie recensioni", "My reviews")}
        </h2>
        {reviews.length === 0 && (
          <div className="card mt-4 flex flex-col items-center p-8 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
              <Icon name="pen" className="h-5 w-5" />
            </span>
            <p className="mt-3 font-medium">{t("Non hai ancora scritto recensioni", "You haven't written any reviews yet")}</p>
            <p className="mt-1 text-sm text-muted">{t("Inizia da un prodotto che usi ogni giorno.", "Start with a product you use every day.")}</p>
            <div className="mt-4 flex gap-2">
              <Link href={p("/scansiona")} className="btn-secondary">
                <Icon name="scan" /> {t("Scansiona", "Scan")}
              </Link>
              <Link href={p("/cerca")} className="btn-primary">
                {t("Cerca un prodotto", "Search for a product")}
              </Link>
            </div>
          </div>
        )}
        <ul className="mt-4 space-y-2">
          {reviews.map((r) => (
            <li key={r.id} className="card p-4 text-sm">
              <div className="flex items-start gap-3">
                <Link href={p(`/prodotto/${r.product.slug}`)} className="min-w-0 flex-1 font-medium hover:text-accent">
                  <span className="line-clamp-2">{r.product.nome}</span>
                </Link>
                <Stars value={r.voto} size="text-sm" />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATO[r.stato].cls}`}>
                  {t(STATO[r.stato].label, STATO[r.stato].en)}
                </span>
                {r.verificata && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-ok-soft px-2.5 py-0.5 text-xs text-ok">
                    <Icon name="verified" className="h-3.5 w-3.5" />
                    {t("Verificata", "Verified")}
                  </span>
                )}
                {r.receipt?.esito === "in_attesa" && (
                  <span className="rounded-full bg-warn-soft px-2.5 py-0.5 text-xs text-warn">{t("Scontrino in verifica", "Receipt being checked")}</span>
                )}
                <Link
                  href={p(`/prodotto/${r.product.slug}/recensisci`)}
                  className="ml-auto inline-flex items-center gap-1 text-xs text-muted hover:text-accent"
                >
                  <Icon name="pen" className="h-3.5 w-3.5" /> {t("Modifica", "Edit")}
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {products.length > 0 && (
        <section aria-labelledby="aggiunti" className="mt-10">
          <h2 id="aggiunti" className="text-2xl font-medium">
            {t("Prodotti che hai aggiunto", "Products you've added")}
          </h2>
          <ul className="mt-4 space-y-2">
            {products.map((p) => (
              <li key={p.id} className="card flex items-center gap-2 p-4 text-sm">
                <span className="mr-auto line-clamp-1">{p.nome}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATO[p.stato].cls}`}>
                  {t(STATO[p.stato].label, STATO[p.stato].en)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-12 border-t border-border pt-6" aria-labelledby="privacy">
        <h2 id="privacy" className="text-lg font-medium">
          {t("Privacy e dati", "Privacy and data")}
        </h2>
        <p className="mt-1 mb-4 text-sm text-muted">
          {t(
            "Gli scontrini vengono cancellati subito dopo la verifica: conserviamo solo l'esito.",
            "Receipts are deleted straight after they're checked: we only keep the result.",
          )}
        </p>
        <div className="flex flex-wrap items-start gap-4">
          {/* Download di un file JSON da una route API, non una pagina: serve un <a> normale */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/api/account/export" className="btn-secondary">
            {t("Scarica i miei dati", "Download my data")}
          </a>
          <DeleteAccount />
        </div>
      </section>
    </main>
  );
}
