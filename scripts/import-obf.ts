/**
 * Importa prodotti skincare da Open Beauty Facts (licenza ODbL).
 *
 *   npm run import:obf                       # API, prodotti venduti in Italia, 5 pagine
 *   npm run import:obf -- --pages 20         # più pagine
 *   npm run import:obf -- --file dump.jsonl  # da un dump JSONL scaricato
 *
 * L'import è idempotente: aggiorna i prodotti esistenti per EAN.
 */
import "dotenv/config";
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import { prisma } from "../src/lib/db/prisma";
import { mapObfProduct, OBF_FIELDS, type MappedProduct, type ObfProduct } from "../src/lib/catalog/obf";

const args = process.argv.slice(2);
const arg = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const UA = "RecensioniReali/0.1 (import catalogo)";

async function* fromApi(pages: number): AsyncGenerator<ObfProduct> {
  for (let page = 1; page <= pages; page++) {
    const url = new URL("https://world.openbeautyfacts.org/api/v2/search");
    url.searchParams.set("countries_tags_en", "italy");
    url.searchParams.set("fields", OBF_FIELDS.join(","));
    url.searchParams.set("page_size", "100");
    url.searchParams.set("page", String(page));
    url.searchParams.set("sort_by", "unique_scans_n");
    const res = await fetch(url, { headers: { "user-agent": UA } });
    if (!res.ok) {
      if (page === 1) throw new Error(`OBF ${res.status} su pagina ${page}`);
      // L'API limita le pagine di ricerca: per cataloghi grandi usa il dump (--file)
      console.warn(`OBF ${res.status} su pagina ${page}: mi fermo qui. Per importare tutto usa --file con il dump JSONL.`);
      return;
    }
    const data = (await res.json()) as { products?: ObfProduct[] };
    if (!data.products?.length) return;
    console.log(`Pagina ${page}: ${data.products.length} prodotti`);
    yield* data.products;
    await new Promise((r) => setTimeout(r, 1000)); // rispetta i limiti dell'API
  }
}

async function* fromFile(file: string): AsyncGenerator<ObfProduct> {
  const rl = createInterface({ input: createReadStream(file) });
  for await (const line of rl) {
    if (line.trim()) yield JSON.parse(line) as ObfProduct;
  }
}

const brandCache = new Map<string, string>();
async function brandId(b: MappedProduct["brand"]): Promise<string | null> {
  if (!b) return null;
  const cached = brandCache.get(b.slug);
  if (cached) return cached;
  const row = await prisma.brand.upsert({ where: { slug: b.slug }, update: {}, create: b });
  brandCache.set(b.slug, row.id);
  return row.id;
}

export async function upsertMapped(m: MappedProduct) {
  const data = {
    nome: m.nome,
    brandId: await brandId(m.brand),
    categoria: m.categoria,
    ingredienti: m.ingredienti,
    immagineUrl: m.immagineUrl,
    tags: m.tags,
    senzaProfumo: m.senzaProfumo,
    searchText: m.searchText,
  };
  await prisma.product.upsert({
    where: { ean: m.ean },
    update: data,
    create: { ...data, ean: m.ean, slug: m.slug, fonte: "obf", stato: "approvata" },
  });
}

async function main() {
  const file = arg("file");
  const source = file ? fromFile(file) : fromApi(Number(arg("pages") ?? 5));
  let seen = 0;
  let imported = 0;
  for await (const p of source) {
    seen++;
    const m = mapObfProduct(p);
    if (!m) continue;
    await upsertMapped(m);
    imported++;
  }
  console.log(`Fatto: ${imported} prodotti skincare importati su ${seen} letti.`);
}

if (process.argv[1]?.includes("import-obf")) {
  main()
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
