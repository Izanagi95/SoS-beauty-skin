import type { Metadata } from "next";
import Link from "next/link";
import { Stars } from "@/components/Stars";
import { signOut } from "@/lib/auth/actions";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { BADGES, POINTS } from "@/lib/reviews/badges";
import { DeleteAccount } from "./DeleteAccount";
import { Icon } from "@/components/Icon";

export const metadata: Metadata = { title: "Il mio profilo", robots: { index: false } };

const STATO = {
  in_attesa: { label: "In moderazione", cls: "bg-warn-soft text-warn" },
  approvata: { label: "Pubblicata", cls: "bg-accent-soft text-accent" },
  rifiutata: { label: "Non pubblicata", cls: "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300" },
} as const;

export default async function ProfilePage(props: PageProps<"/profilo">) {
  const sp = await props.searchParams;
  const user = await requireUser("/profilo");
  const [profile, reviews, products] = await Promise.all([
    prisma.profile.findUniqueOrThrow({ where: { userId: user.id } }),
    prisma.review.findMany({
      where: { userId: user.id },
      orderBy: { creatoIl: "desc" },
      include: { product: { select: { nome: true, slug: true } }, receipt: { select: { esito: true } } },
    }),
    prisma.product.findMany({ where: { creatoDa: user.id }, orderBy: { creatoIl: "desc" } }),
  ]);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6">
      {sp.inviata && (
        <p role="status" className="mb-4 rounded-xl bg-accent-soft p-3 text-sm text-accent">
          Grazie! La recensione è in moderazione e sarà pubblicata dopo la verifica.
        </p>
      )}
      {sp.prodotto && (
        <p role="status" className="mb-4 rounded-xl bg-accent-soft p-3 text-sm text-accent">
          Grazie! Il prodotto sarà pubblicato dopo la verifica.
        </p>
      )}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Ciao {profile.nome ?? ""}</h1>
          <p className="text-sm text-muted">{user.email}</p>
        </div>
        <form action={signOut}>
          <button className="btn-secondary">Esci</button>
        </form>
      </div>

      <section className="card mt-6 p-5">
        <p className="text-3xl font-semibold text-accent">{profile.punti} punti</p>
        <p className="mt-1 text-xs text-muted">
          +{POINTS.recensioneApprovata} per recensione pubblicata · +{POINTS.scontrinoVerificato} per scontrino
          verificato · +{POINTS.prodottoApprovato} per prodotto aggiunto
        </p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {BADGES.map((b) => {
            const has = profile.badge.includes(b.id);
            return (
              <li
                key={b.id}
                className={`rounded-full px-3 py-1 text-xs font-medium ${has ? "bg-accent-soft text-accent" : "bg-border/50 text-muted line-through decoration-transparent opacity-60"}`}
                title={has ? "Ottenuto" : "Da sbloccare"}
              >
                {has && <Icon name="award" className="mr-1 h-3.5 w-3.5 align-[-2px]" />}
                {b.nome}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold">Le mie recensioni</h2>
        {reviews.length === 0 && (
          <p className="text-sm text-muted">
            Non hai ancora scritto recensioni. <Link href="/cerca" className="text-accent underline">Cerca un prodotto</Link>.
          </p>
        )}
        <ul className="space-y-2">
          {reviews.map((r) => (
            <li key={r.id} className="card flex flex-wrap items-center gap-2 p-3 text-sm">
              <Link href={`/prodotto/${r.product.slug}`} className="mr-auto font-medium hover:underline">
                {r.product.nome}
              </Link>
              <Stars value={r.voto} size="text-sm" />
              {r.verificata && <span className="rounded-full bg-ok-soft px-2 py-0.5 text-xs text-ok"><Icon name="verified" className="mr-1 h-3.5 w-3.5 align-[-2px]" />Verificata</span>}
              {r.receipt?.esito === "in_attesa" && (
                <span className="rounded-full bg-warn-soft px-2 py-0.5 text-xs text-warn">Scontrino in verifica</span>
              )}
              <span className={`rounded-full px-2 py-0.5 text-xs ${STATO[r.stato].cls}`}>{STATO[r.stato].label}</span>
              <Link href={`/prodotto/${r.product.slug}/recensisci`} className="text-xs text-muted underline">
                Modifica
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10 border-t border-border pt-6" aria-labelledby="privacy">
        <h2 id="privacy" className="mb-2 text-lg font-semibold">
          Privacy e dati
        </h2>
        <p className="mb-3 text-sm text-muted">
          Gli scontrini vengono cancellati subito dopo la verifica: conserviamo solo l&apos;esito.
        </p>
        <div className="flex flex-wrap items-start gap-4">
          <a href="/api/account/export" className="btn-secondary">
            Scarica i miei dati
          </a>
          <DeleteAccount />
        </div>
      </section>

      {products.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold">Prodotti che hai aggiunto</h2>
          <ul className="space-y-2">
            {products.map((p) => (
              <li key={p.id} className="card flex items-center gap-2 p-3 text-sm">
                <span className="mr-auto">{p.nome}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs ${STATO[p.stato].cls}`}>{STATO[p.stato].label}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
