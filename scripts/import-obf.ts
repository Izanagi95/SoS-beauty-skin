/**
 * Importa prodotti skincare da Open Beauty Facts (licenza ODbL).
 *
 *   npm run import:obf                       # API, prodotti venduti in Italia, 5 pagine
 *   npm run import:obf -- --pages 20         # più pagine
 *   npm run import:obf -- --file dump.jsonl  # da un dump JSONL scaricato
 *   npm run import:obf -- --file data/en.openbeautyfacts.org.products.csv.gz   # dump CSV (anche .gz)
 *   opzioni: --country italy (solo prodotti venduti in quel paese), --dry (conta senza scrivere)
 *
 * L'import è idempotente: aggiorna i prodotti esistenti per EAN.
 */
import "dotenv/config";
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import { createGunzip } from "node:zlib";
import { prisma } from "../src/lib/db/prisma";
import { mapObfProduct, OBF_FIELDS, type MappedProduct, type ObfProduct } from "../src/lib/catalog/obf";

const args = process.argv.slice(2);
const arg = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const UA = "SoSBeautySkin/0.1 (import catalogo)";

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

function openLines(file: string) {
  const raw = createReadStream(file);
  return createInterface({ input: file.endsWith(".gz") ? raw.pipe(createGunzip()) : raw, crlfDelay: Infinity });
}

const list = (v: string | undefined) => (v ? v.split(",").map((x) => x.trim()).filter(Boolean) : []);

async function* fromFile(file: string): AsyncGenerator<ObfProduct & { countries?: string[] }> {
  if (!/\.csv(\.gz)?$/.test(file)) {
    for await (const line of openLines(file)) if (line.trim()) yield JSON.parse(line) as ObfProduct;
    return;
  }
  // Export CSV di OBF: separato da tabulazioni, prima riga = intestazioni
  let cols: string[] | null = null;
  for await (const line of openLines(file)) {
    const cells = line.split("	");
    if (!cols) {
      cols = cells;
      continue;
    }
    if (cells.length !== cols.length) continue; // riga spezzata o malformata
    const r: Record<string, string> = {};
    cols.forEach((c, i) => (r[c] = cells[i]));
    yield {
      code: r.code,
      product_name: r.product_name,
      brands: r.brands_en || r.brands,
      categories_tags: list(r.categories_tags),
      labels_tags: list(r.labels_tags),
      ingredients_text: r.ingredients_text,
      image_front_url: r.image_url,
      countries: list(r.countries_tags),
    };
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
  const save = (slug: string) =>
    prisma.product.upsert({
      where: { ean: m.ean },
      update: data,
      create: { ...data, ean: m.ean, slug, fonte: "obf", stato: "approvata" },
    });
  try {
    await save(m.slug);
  } catch (e) {
    // Stesso nome e stesse ultime 6 cifre (es. versione UPC ed EAN): slug con l'EAN completo
    if ((e as { code?: string }).code !== "P2002") throw e;
    await save(m.slug.replace(/-\d{6}$/, `-${m.ean}`));
  }
}

async function main() {
  const file = arg("file");
  const source = file ? fromFile(file) : fromApi(Number(arg("pages") ?? 5));
  const country = arg("country");
  const dry = args.includes("--dry");
  let seen = 0;
  let imported = 0;
  // Scritture in parallelo a piccoli gruppi: molto più veloce verso un DB remoto
  let batch: MappedProduct[] = [];
  const flush = async () => {
    if (!dry) {
      for (const m of batch) await brandId(m.brand); // i brand prima, per evitare doppioni concorrenti
      await Promise.all(batch.map(upsertMapped));
    }
    imported += batch.length;
    batch = [];
    if (imported % 1000 < 20) console.log(`… ${imported} importati (${seen} letti)`);
  };
  const seenEan = new Set<string>();
  for await (const p of source) {
    seen++;
    const countries = (p as { countries?: string[] }).countries;
    if (country && countries && !countries.includes(`en:${country}`)) continue;
    const m = mapObfProduct(p);
    if (!m || seenEan.has(m.ean)) continue;
    seenEan.add(m.ean);
    batch.push(m);
    if (batch.length >= 20) await flush();
  }
  await flush();
  console.log(`Fatto: ${imported} prodotti skincare ${dry ? "da importare" : "importati"} su ${seen} letti.`);
}

if (process.argv[1]?.includes("import-obf")) {
  main()
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
