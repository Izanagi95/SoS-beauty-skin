/**
 * Aggiunge al testo di ricerca dei prodotti già in catalogo il nome originale della marca
 * (coreano, giapponese), così si trovano anche scrivendo 에스트라 o 雪肌精.
 * I nuovi import lo fanno già da soli; serve solo per i prodotti importati prima.
 *
 *   npm run nomi-originali
 */
import "dotenv/config";
import { prisma } from "../src/lib/db/prisma";
import { buildSearchText } from "../src/lib/catalog/attributes";
import { NATIVE_BRAND_SLUGS } from "../src/lib/catalog/native-names";

async function main() {
  const products = await prisma.product.findMany({
    where: { brand: { slug: { in: NATIVE_BRAND_SLUGS } } },
    select: { id: true, nome: true, searchText: true, brand: { select: { nome: true } } },
  });
  let changed = 0;
  for (const p of products) {
    const searchText = buildSearchText(p.brand?.nome, p.nome);
    if (searchText === p.searchText) continue;
    await prisma.product.update({ where: { id: p.id }, data: { searchText } });
    changed++;
  }
  console.log(`Fatto: ${changed} prodotti aggiornati su ${products.length}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
