/**
 * Riapplica cleanTitle ai nomi dei prodotti importati da siti e rivenditori
 * (es. "Lip Serum - 6 Colors" → "Lip Serum"). Lo slug resta quello di prima: i link condivisi funzionano.
 * Uso: npm run pulisci-nomi [-- --dry]
 */
import "dotenv/config";
import { prisma } from "../src/lib/db/prisma";
import { cleanTitle } from "../src/lib/catalog/shopify";
import { buildSearchText } from "../src/lib/catalog/attributes";

async function main() {
  const dry = process.argv.includes("--dry");
  const prodotti = await prisma.product.findMany({
    where: { fonte: { in: ["sito_brand", "rivenditore"] } },
    select: { id: true, nome: true, brand: { select: { nome: true } } },
  });
  let cambiati = 0;
  for (const p of prodotti) {
    const nome = cleanTitle(p.nome);
    if (nome === p.nome || nome.length < 3) continue;
    cambiati++;
    if (dry) {
      console.log(`${p.nome}  →  ${nome}`);
      continue;
    }
    await prisma.product.update({
      where: { id: p.id },
      data: { nome, searchText: buildSearchText(p.brand?.nome ?? "", nome) },
    });
  }
  console.log(`Fatto: ${cambiati} nomi ${dry ? "da pulire" : "puliti"} su ${prodotti.length}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
