/**
 * Traduce in italiano le descrizioni dei prodotti (spesso in inglese) con Gemini.
 * L'originale resta in "descrizione", la traduzione va in "descrizione_it".
 * Le descrizioni già in italiano vengono copiate senza chiamare il modello.
 *
 *   npm run traduci-descrizioni                 # tutte quelle non ancora tradotte
 *   npm run traduci-descrizioni -- --limite 20  # solo le prime 20
 *   npm run traduci-descrizioni -- --dry        # mostra senza salvare
 * Si può interrompere e rilanciare: riprende da quelle mancanti.
 */
import "dotenv/config";
import { prisma } from "../src/lib/db/prisma";
import { geminiClient } from "../src/lib/ai/llm";
import { env } from "../src/lib/env";

const args = process.argv.slice(2);
const DRY = args.includes("--dry");
const li = args.indexOf("--limite");
const LIMITE = li >= 0 ? Number(args[li + 1]) : Infinity;
/** Pausa tra le chiamate: resta sotto i limiti del piano gratuito di Gemini */
const PAUSA_MS = 4500;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const IT_WORDS = /\b(della|delle|pelle|il|che|per|con|una|questo|viso|non|sono|gli|nella)\b/gi;
/** Testo già in italiano: tante parole italiane comuni */
export const isItalian = (t: string) => (t.match(IT_WORDS)?.length ?? 0) / Math.max(t.split(/\s+/).length, 1) > 0.08;

const PROMPT = (testo: string) => `Traduci in italiano questa descrizione di un prodotto skincare.
Regole: mantieni gli a capo; le righe che finiscono con ":" sono titoli: traducili anche loro (es. "Benefits:" -> "Benefici:", "How to use:" -> "Modo d'uso:") e lascia i ":" finali; non tradurre nomi di marche,
prodotti e ingredienti INCI; non aggiungere né togliere informazioni; tono naturale e semplice.
Rispondi solo con JSON: {"it": "<traduzione>"}

Testo:
${testo}`;

async function main() {
  if (!env.geminiApiKey) throw new Error("GEMINI_API_KEY mancante");
  const prodotti = await prisma.product.findMany({
    where: { descrizione: { not: null }, descrizioneIt: null, stato: "approvata" },
    select: { id: true, nome: true, descrizione: true },
    orderBy: [{ recensioniEsterne: { sort: "desc", nulls: "last" } }, { nome: "asc" }],
    take: Number.isFinite(LIMITE) ? LIMITE : undefined,
  });
  console.log(`${prodotti.length} descrizioni da tradurre`);
  let ok = 0;
  let errori = 0;
  for (const [i, p] of prodotti.entries()) {
    const testo = p.descrizione!.slice(0, 6000);
    try {
      let it: string;
      if (isItalian(testo)) it = testo;
      else {
        const res = (await geminiClient.generateJson(PROMPT(testo))) as { it?: unknown };
        if (typeof res.it !== "string" || res.it.trim().length < 20) throw new Error("risposta vuota");
        it = res.it.trim();
        await sleep(PAUSA_MS);
      }
      if (DRY) console.log(`\n--- ${p.nome}\n${it.slice(0, 300)}`);
      else await prisma.product.update({ where: { id: p.id }, data: { descrizioneIt: it } });
      ok++;
    } catch (e) {
      errori++;
      const msg = String(e);
      console.warn(`${p.nome}: ${msg.slice(0, 150)}`);
      // Quota finita: ci fermiamo, si rilancia più tardi
      if (msg.includes(" 429")) {
        console.warn("Limite di Gemini raggiunto: rilancia più tardi, riprende da qui.");
        break;
      }
      await sleep(PAUSA_MS);
    }
    if ((i + 1) % 25 === 0) console.log(`${i + 1}/${prodotti.length} (ok ${ok}, errori ${errori})`);
  }
  console.log(`Fatto: ${ok} tradotte, ${errori} errori`);
  await prisma.$disconnect();
}

main();
