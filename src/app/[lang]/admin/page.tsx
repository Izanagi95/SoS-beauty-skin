import type { Metadata } from "next";
import Link from "next/link";
import { Stars } from "@/components/Stars";
import { moderateProduct, moderateReceipt, moderateReview } from "@/lib/admin/actions";
import { requireAdmin } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { features } from "@/lib/env";
import { scoreSpam } from "@/lib/spam/score";
import { publicUrl } from "@/lib/storage";
import { Icon } from "@/components/Icon";

export const metadata: Metadata = { title: "Moderazione", robots: { index: false } };
export const dynamic = "force-dynamic";

const TABS = { recensioni: "Recensioni", scontrini: "Scontrini", prodotti: "Prodotti", statistiche: "Statistiche" } as const;
type Tab = keyof typeof TABS;

function Empty({ text }: { text: string }) {
  return (
    <div className="card flex flex-col items-center p-10 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ok-soft text-ok">
        <Icon name="check" className="h-5 w-5" />
      </span>
      <p className="mt-3 font-medium">Tutto in ordine</p>
      <p className="mt-1 text-sm text-muted">{text}</p>
    </div>
  );
}

function Decision({ name, value, extra }: { name: string; value: string; extra?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input type="hidden" name={name} value={value} />
      {extra}
      <button name="decision" value="approvata" className="btn-primary !py-1.5">
        Approva
      </button>
      <button name="decision" value="rifiutata" className="btn-secondary !py-1.5">
        Rifiuta
      </button>
    </div>
  );
}

export default async function AdminPage(props: PageProps<"/[lang]/admin">) {
  await requireAdmin();
  const sp = await props.searchParams;
  const tab: Tab = typeof sp.tab === "string" && sp.tab in TABS ? (sp.tab as Tab) : "recensioni";

  const [nReviews, nReceipts, nProducts] = await Promise.all([
    prisma.review.count({ where: { stato: "in_attesa" } }),
    prisma.receipt.count({ where: { esito: "in_attesa", filePath: { not: null } } }),
    prisma.product.count({ where: { stato: "in_attesa" } }),
  ]);
  const counts: Record<Tab, number | null> = { recensioni: nReviews, scontrini: nReceipts, prodotti: nProducts, statistiche: null };

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:py-10">
      <p className="eyebrow">Admin</p>
      <h1 className="mt-1 text-3xl font-medium">Moderazione</h1>
      {!features.ai && (
        <p className="mt-2 text-xs text-muted">IA non configurata (GEMINI_API_KEY): i riassunti non vengono generati.</p>
      )}
      <nav className="-mx-4 mt-5 flex gap-2 overflow-x-auto chip-scroll px-4 py-1">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <Link
            key={t}
            href={`/admin?tab=${t}`}
            aria-current={t === tab ? "page" : undefined}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm ${t === tab ? "border-accent bg-accent text-white dark:text-stone-950" : "border-border bg-surface hover:border-accent/50"}`}
          >
            {TABS[t]}
            {counts[t] ? (
              <span className={`rounded-full px-1.5 text-xs ${t === tab ? "bg-white/25" : "bg-warn-soft text-warn"}`}>
                {counts[t]}
              </span>
            ) : null}
          </Link>
        ))}
      </nav>
      <div className="mt-6">
        {tab === "recensioni" && <ReviewQueue />}
        {tab === "scontrini" && <ReceiptQueue />}
        {tab === "prodotti" && <ProductQueue />}
        {tab === "statistiche" && <Stats />}
      </div>
    </main>
  );
}

async function ReviewQueue() {
  const reviews = await prisma.review.findMany({
    where: { stato: "in_attesa" },
    orderBy: [{ spamScore: "desc" }, { creatoIl: "asc" }],
    take: 50,
    include: { product: { select: { nome: true, slug: true } }, user: { select: { nome: true, email: true } }, receipt: true },
  });
  if (!reviews.length) return <Empty text="Nessuna recensione da moderare." />;
  return (
    <ul className="space-y-3">
      {reviews.map((r) => {
        const motivi = scoreSpam({ testo: r.testo, altriTesti: [], recensioniUltime24h: 0 }).motivi;
        return (
          <li key={r.id} className="card p-4">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Link href={`/prodotto/${r.product.slug}`} className="font-medium hover:underline">
                {r.product.nome}
              </Link>
              <Stars value={r.voto} size="text-sm" />
              <span className="text-muted">da {r.user.nome ?? r.user.email}</span>
              {r.mesiUtilizzo != null && <span className="text-muted">· {r.mesiUtilizzo} mesi</span>}
              {r.receipt && <span className="rounded-full bg-ok-soft px-2 py-0.5 text-xs text-ok">con scontrino</span>}
              <span
                className={`ml-auto rounded-full px-2 py-0.5 text-xs ${r.spamScore >= 0.6 ? "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300" : r.spamScore >= 0.3 ? "bg-warn-soft text-warn" : "bg-accent-soft text-accent"}`}
              >
                spam {Math.round(r.spamScore * 100)}%
              </span>
            </div>
            {motivi.length > 0 && <p className="mt-1 text-xs text-warn">{motivi.join(" · ")}</p>}
            <p className="mt-2 whitespace-pre-line text-sm">{r.testo}</p>
            {(r.pro || r.contro) && (
              <p className="mt-1 text-sm text-muted">
                {r.pro && <>Pro: {r.pro}. </>}
                {r.contro && <>Contro: {r.contro}.</>}
              </p>
            )}
            <form action={moderateReview} className="mt-3">
              <Decision name="reviewId" value={r.id} />
            </form>
          </li>
        );
      })}
    </ul>
  );
}

async function ReceiptQueue() {
  const receipts = await prisma.receipt.findMany({
    where: { esito: "in_attesa", filePath: { not: null } },
    take: 30,
    include: { review: { include: { product: { select: { nome: true, brand: { select: { nome: true } } } }, user: { select: { nome: true } } } } },
  });
  if (!receipts.length) return <Empty text="Nessuno scontrino da verificare." />;
  return (
    <ul className="space-y-4">
      {receipts.map((rc) => {
        const url = publicUrl("scontrini", rc.filePath!);
        const isPdf = rc.filePath!.endsWith(".pdf");
        return (
          <li key={rc.id} className="card grid gap-4 p-4 sm:grid-cols-[220px_1fr]">
            <a href={url} target="_blank" rel="noopener" className="block">
              {isPdf ? (
                <span className="btn-secondary w-full">Apri PDF</span>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={url} alt="Scontrino" className="max-h-72 w-full rounded-lg bg-white object-contain" />
              )}
            </a>
            <div className="text-sm">
              <p className="font-medium">
                {rc.review.product.brand?.nome} {rc.review.product.nome}
              </p>
              <p className="text-muted">Recensione di {rc.review.user.nome}</p>
              <p className="mt-1 line-clamp-3 text-xs">{rc.review.testo}</p>
              <p className="mt-2 text-xs text-muted">
                Verifica: il prodotto compare nello scontrino, la data è plausibile, il negozio è reale. Non
                trascrivere dati personali. Dopo la decisione il file viene cancellato.
              </p>
              <form action={moderateReceipt} className="mt-3 space-y-2">
                <Decision
                  name="receiptId"
                  value={rc.id}
                  extra={<input name="note" placeholder="Nota (facoltativa)" className="input !w-56 !py-1.5 text-sm" />}
                />
              </form>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

async function ProductQueue() {
  const products = await prisma.product.findMany({
    where: { stato: "in_attesa" },
    orderBy: { creatoIl: "asc" },
    take: 30,
    include: { brand: true },
  });
  if (!products.length) return <Empty text="Nessun prodotto da verificare." />;
  return (
    <ul className="space-y-4">
      {products.map((p) => (
        <li key={p.id} className="card p-4">
          <div className="flex gap-3">
            {[p.immagineUrl, p.immagineRetroUrl].filter(Boolean).map((src) => (
              <a key={src} href={src!} target="_blank" rel="noopener">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src!} alt="" className="h-40 w-40 rounded-lg bg-white object-contain" />
              </a>
            ))}
          </div>
          <form action={moderateProduct} className="mt-3 grid gap-2 sm:grid-cols-2">
            <label className="text-sm">
              <span className="label">Brand</span>
              <input name="brand" defaultValue={p.brand?.nome} required className="input !py-1.5" />
            </label>
            <label className="text-sm">
              <span className="label">Nome</span>
              <input name="nome" defaultValue={p.nome} required className="input !py-1.5" />
            </label>
            <p className="text-xs text-muted sm:col-span-2">EAN: {p.ean ?? "—"} · {p.ingredienti ? "ingredienti presenti" : "senza ingredienti"}</p>
            <div className="sm:col-span-2">
              <Decision name="productId" value={p.id} />
            </div>
          </form>
        </li>
      ))}
    </ul>
  );
}

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 24 * 3600 * 1000);
}

async function Stats() {
  const since = daysAgo(30);
  const [prodotti, recensioni, verificate, utenti, clicks, byStore] = await Promise.all([
    prisma.product.count({ where: { stato: "approvata" } }),
    prisma.review.count({ where: { stato: "approvata" } }),
    prisma.review.count({ where: { stato: "approvata", verificata: true } }),
    prisma.profile.count(),
    prisma.click.count({ where: { creatoIl: { gte: since } } }),
    prisma.click.groupBy({ by: ["negozio"], where: { creatoIl: { gte: since } }, _count: { _all: true }, orderBy: { _count: { negozio: "desc" } } }),
  ]);
  const tiles = [
    ["Prodotti pubblicati", prodotti],
    ["Recensioni pubblicate", recensioni],
    ["di cui verificate", verificate],
    ["Utenti registrati", utenti],
    ["Clic ai negozi (30 gg)", clicks],
  ] as const;
  return (
    <div>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tiles.map(([label, n]) => (
          <div key={label} className="card p-4">
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="mt-1 font-display text-3xl text-accent">{n}</dd>
          </div>
        ))}
      </dl>
      {byStore.length > 0 && (
        <table className="mt-6 w-full text-sm">
          <caption className="mb-2 text-left font-medium">Clic per negozio (30 giorni)</caption>
          <tbody>
            {byStore.map((s) => (
              <tr key={s.negozio} className="border-b border-border">
                <td className="py-1.5">{s.negozio}</td>
                <td className="py-1.5 text-right">{s._count._all}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
