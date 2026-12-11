import type { Metadata } from "next";
import Link from "next/link";
import { ProductImage } from "@/components/ProductImage";
import { Stars } from "@/components/Stars";
import { SKIN_TYPES } from "@/lib/catalog/attributes";
import { setSkinType } from "@/lib/favorites/actions";
import { signOut } from "@/lib/auth/actions";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { BADGES, POINTS } from "@/lib/reviews/badges";
import { DeleteAccount } from "./DeleteAccount";
import { Icon } from "@/components/Icon";

export const metadata: Metadata = { title: "Il mio profilo", robots: { index: false } };

const STATO = {
  in_attesa: { label: "In moderazione", cls: "bg-warn-soft text-warn" },
  approvata: { label: "Pubblicata", cls: "bg-ok-soft text-ok" },
  rifiutata: { label: "Non pubblicata", cls: "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300" },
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
      {sp.inviata && <Notice>Grazie! La recensione è in moderazione e sarà pubblicata dopo la verifica.</Notice>}
      {sp.prodotto && <Notice>Grazie! Il prodotto sarà pubblicato dopo la verifica.</Notice>}

      <div className="flex items-center gap-4">
        <span
          aria-hidden
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-accent-soft font-display text-xl text-accent"
        >
          {nome.charAt(0).toUpperCase() || "?"}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl leading-tight font-medium break-words sm:text-3xl">Ciao {nome}</h1>
          <p className="truncate text-sm text-muted">{user.email}</p>
        </div>
        <form action={signOut}>
          <button className="btn-secondary">Esci</button>
        </form>
      </div>

      <section aria-label="I tuoi numeri" className="mt-8 grid grid-cols-3 gap-3">
        {[
          { n: profile.punti, label: "punti" },
          { n: reviews.length, label: reviews.length === 1 ? "recensione" : "recensioni" },
          { n: verificate, label: "verificate" },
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
                {b.nome}
                <span className="sr-only">{has ? "(ottenuto)" : "(da sbloccare)"}</span>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-xs text-muted">
          +{POINTS.recensioneApprovata} punti per recensione pubblicata · +{POINTS.scontrinoVerificato} per scontrino
          verificato · +{POINTS.prodottoApprovato} per prodotto aggiunto
        </p>
      </section>

      <section aria-labelledby="pelle" className="card mt-3 p-5">
        <h2 id="pelle" className="text-lg font-medium">
          La mia pelle
        </h2>
        <p className="mt-1 text-sm text-muted">
          Ricerca e prodotti di tendenza partono già filtrati per il tuo tipo di pelle. Puoi sempre scegliere
          &quot;Tutte le pelli&quot;.
        </p>
        <form action={setSkinType} className="mt-3 flex flex-wrap gap-2">
          {[["", "Non indicato"] as const, ...Object.entries(SKIN_TYPES)].map(([id, label]) => {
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
          I miei preferiti
        </h2>
        {preferiti.length === 0 ? (
          <p className="card mt-4 flex items-center gap-3 p-5 text-sm text-muted">
            <Icon name="heart" className="h-5 w-5 text-accent" />
            Tocca &quot;Salva&quot; nella scheda di un prodotto per ritrovarlo qui.
          </p>
        ) : (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {preferiti.map(({ product: p, productId }) => (
              <li key={productId}>
                <Link
                  href={`/prodotto/${p.slug}`}
                  className="card flex items-center gap-3 p-3 text-sm transition-shadow hover:shadow-md"
                >
                  <ProductImage src={p.immagineUrl} alt="" size={56} />
                  <span className="min-w-0">
                    {p.brand && (
                      <span className="block truncate text-xs uppercase tracking-wide text-muted">{p.brand.nome}</span>
                    )}
                    <span className="line-clamp-2 font-medium">{p.nome}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="mie" className="mt-10">
        <h2 id="mie" className="text-2xl font-medium">
          Le mie recensioni
        </h2>
        {reviews.length === 0 && (
          <div className="card mt-4 flex flex-col items-center p-8 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
              <Icon name="pen" className="h-5 w-5" />
            </span>
            <p className="mt-3 font-medium">Non hai ancora scritto recensioni</p>
            <p className="mt-1 text-sm text-muted">Inizia da un prodotto che usi ogni giorno.</p>
            <div className="mt-4 flex gap-2">
              <Link href="/scansiona" className="btn-secondary">
                <Icon name="scan" /> Scansiona
              </Link>
              <Link href="/cerca" className="btn-primary">
                Cerca un prodotto
              </Link>
            </div>
          </div>
        )}
        <ul className="mt-4 space-y-2">
          {reviews.map((r) => (
            <li key={r.id} className="card p-4 text-sm">
              <div className="flex items-start gap-3">
                <Link href={`/prodotto/${r.product.slug}`} className="min-w-0 flex-1 font-medium hover:text-accent">
                  <span className="line-clamp-2">{r.product.nome}</span>
                </Link>
                <Stars value={r.voto} size="text-sm" />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATO[r.stato].cls}`}>
                  {STATO[r.stato].label}
                </span>
                {r.verificata && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-ok-soft px-2.5 py-0.5 text-xs text-ok">
                    <Icon name="verified" className="h-3.5 w-3.5" />
                    Verificata
                  </span>
                )}
                {r.receipt?.esito === "in_attesa" && (
                  <span className="rounded-full bg-warn-soft px-2.5 py-0.5 text-xs text-warn">Scontrino in verifica</span>
                )}
                <Link
                  href={`/prodotto/${r.product.slug}/recensisci`}
                  className="ml-auto inline-flex items-center gap-1 text-xs text-muted hover:text-accent"
                >
                  <Icon name="pen" className="h-3.5 w-3.5" /> Modifica
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {products.length > 0 && (
        <section aria-labelledby="aggiunti" className="mt-10">
          <h2 id="aggiunti" className="text-2xl font-medium">
            Prodotti che hai aggiunto
          </h2>
          <ul className="mt-4 space-y-2">
            {products.map((p) => (
              <li key={p.id} className="card flex items-center gap-2 p-4 text-sm">
                <span className="mr-auto line-clamp-1">{p.nome}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATO[p.stato].cls}`}>
                  {STATO[p.stato].label}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-12 border-t border-border pt-6" aria-labelledby="privacy">
        <h2 id="privacy" className="text-lg font-medium">
          Privacy e dati
        </h2>
        <p className="mt-1 mb-4 text-sm text-muted">
          Gli scontrini vengono cancellati subito dopo la verifica: conserviamo solo l&apos;esito.
        </p>
        <div className="flex flex-wrap items-start gap-4">
          <a href="/api/account/export" className="btn-secondary">
            Scarica i miei dati
          </a>
          <DeleteAccount />
        </div>
      </section>
    </main>
  );
}
