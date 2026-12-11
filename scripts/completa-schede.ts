/**
 * Completa descrizione e ingredienti dei prodotti importati da siti di marche e rivenditori,
 * rileggendo con calma la loro pagina d'origine (fonte_url). Solo i prodotti a cui manca qualcosa.
 *
 * Gira un sito alla volta a turno: se un sito risponde 429 (troppe richieste) lo mette in pausa
 * per un'ora e va avanti con gli altri; dopo 6 pause di fila lo lascia stare.
 * Si può interrompere e rilanciare: riprende da quello che manca.
 *
 *   npm run completa-schede
 *   npm run completa-schede -- --sito www.yesstyle.com   # un solo sito
 *   npm run completa-schede -- --dry                      # mostra senza salvare
 */
import "dotenv/config";
import { prisma } from "../src/lib/db/prisma";
import { findLdProduct } from "../src/lib/catalog/jsonld";
import { extractIngredients, shortDescription } from "../src/lib/catalog/shopify";
import { parseYesStyleDetails } from "../src/lib/catalog/reseller";
import { detectFragranceFree } from "../src/lib/catalog/attributes";

const args = process.argv.slice(2);
const DRY = args.includes("--dry");
const SITO = args.includes("--sito") ? args[args.indexOf("--sito") + 1] : undefined;
const UA = "Mozilla/5.0 (compatible; SoSBeautySkin/0.1; import catalogo)";
/** Pausa minima tra due pagine dello stesso sito */
const PAUSA_SITO_MS = 8000;
const PAUSA_BLOCCO_MS = 60 * 60_000;
const MAX_BLOCCHI = 6;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const stripHtml = (s: string) =>
  s.replace(/<br\s*\/?>|<\/(p|li|div|h\d)>/gi, "\n").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&").replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();

interface Todo {
  id: string;
  nome: string;
  fonteUrl: string;
  descrizione: string | null;
  ingredienti: string | null;
}

/** Descrizione e ingredienti dalla pagina: YesStyle ha sezioni sue, gli altri siti il JSON-LD. */
export function parsePage(url: string, html: string): { descrizione: string | null; ingredienti: string | null } {
  if (/yesstyle\.com/.test(url)) return parseYesStyleDetails(html);
  const ld = findLdProduct(html);
  const descr = ld?.description ?? "";
  return {
    descrizione: descr ? shortDescription(stripHtml(descr)) : null,
    ingredienti: extractIngredients(descr) ?? extractIngredients(html),
  };
}

async function main() {
  const prodotti = await prisma.product.findMany({
    where: {
      stato: "approvata",
      fonteUrl: SITO ? { contains: SITO } : { not: null },
      OR: [{ descrizione: null }, { ingredienti: null }],
    },
    select: { id: true, nome: true, fonteUrl: true, descrizione: true, ingredienti: true },
    // Prima i più popolari
    orderBy: [{ recensioniEsterne: { sort: "desc", nulls: "last" } }, { nome: "asc" }],
  });
  const code = new Map<string, Todo[]>();
  for (const p of prodotti as Todo[]) {
    const host = new URL(p.fonteUrl).host;
    code.set(host, [...(code.get(host) ?? []), p]);
  }
  console.log(`${prodotti.length} schede da completare su ${code.size} siti`);

  const prossimo = new Map<string, number>(); // quando si può richiamare il sito
  const blocchi = new Map<string, number>();
  let fatte = 0;
  let migliorate = 0;
  while ([...code.values()].some((c) => c.length)) {
    const ora = Date.now();
    const pronti = [...code.entries()].filter(([h, c]) => c.length && (prossimo.get(h) ?? 0) <= ora);
    if (!pronti.length) {
      const attesa = Math.min(...[...code.entries()].filter(([, c]) => c.length).map(([h]) => prossimo.get(h)!)) - ora;
      await sleep(Math.max(attesa, 1000));
      continue;
    }
    for (const [host, coda] of pronti) {
      const p = coda[0];
      const res = await fetch(p.fonteUrl, {
        headers: { "user-agent": UA, accept: "text/html" },
        signal: AbortSignal.timeout(30_000),
      }).catch(() => null);
      if (res?.status === 429) {
        const n = (blocchi.get(host) ?? 0) + 1;
        blocchi.set(host, n);
        if (n > MAX_BLOCCHI) {
          console.warn(`${host}: ancora bloccato dopo ${MAX_BLOCCHI} ore, lo lascio (${coda.length} schede)`);
          coda.length = 0;
        } else {
          console.warn(`${host}: troppe richieste, riprovo fra un'ora (${n}/${MAX_BLOCCHI})`);
          prossimo.set(host, Date.now() + PAUSA_BLOCCO_MS);
        }
        continue;
      }
      blocchi.set(host, 0);
      coda.shift();
      prossimo.set(host, Date.now() + PAUSA_SITO_MS);
      fatte++;
      if (!res?.ok) continue;
      const html = await res.text().catch(() => "");
      const d = parsePage(p.fonteUrl, html);
      const data: { descrizione?: string; ingredienti?: string; senzaProfumo?: boolean | null } = {};
      if (!p.descrizione && d.descrizione) data.descrizione = d.descrizione;
      if (!p.ingredienti && d.ingredienti) {
        data.ingredienti = d.ingredienti;
        data.senzaProfumo = detectFragranceFree(d.ingredienti);
      }
      if (Object.keys(data).length) {
        migliorate++;
        if (DRY) console.log(`${p.nome}: ${Object.keys(data).join(", ")}`);
        else await prisma.product.update({ where: { id: p.id }, data });
      }
      if (fatte % 50 === 0) console.log(`${fatte}/${prodotti.length} lette, ${migliorate} completate`);
    }
    await sleep(500);
  }
  console.log(`Fatto: ${fatte} pagine lette, ${migliorate} schede completate`);
  await prisma.$disconnect();
}

main();
