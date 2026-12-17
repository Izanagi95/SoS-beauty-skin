/**
 * Cataloghi prodotti Awin (feed CSV): lettura e abbinamento ai nostri prodotti.
 * Usato da scripts/import-feed-awin.ts.
 */

/** Colonne richieste al servizio feed di Awin */
export const AWIN_COLUMNS = [
  "aw_product_id",
  "merchant_name",
  "product_name",
  "brand_name",
  "description",
  "merchant_deep_link",
  "merchant_image_url",
  "search_price",
  "currency",
  "ean",
  "in_stock",
] as const;

export type AwinRow = Record<(typeof AWIN_COLUMNS)[number], string>;

export function awinFeedUrl(apiKey: string, feedIds: string[], lang = "it"): string {
  return (
    `https://productdata.awin.com/datafeed/download/apikey/${encodeURIComponent(apiKey)}` +
    `/language/${lang}/fid/${feedIds.map(encodeURIComponent).join(",")}` +
    `/columns/${AWIN_COLUMNS.join(",")}/format/csv/delimiter/%2C/compression/gzip/`
  );
}

/** CSV con virgolette doppie (RFC 4180): campi con virgole, a capo e "" all'interno */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      if (row.some((f) => f !== "")) rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f !== "")) rows.push(row);
  return rows;
}

export function toAwinRows(table: string[][]): AwinRow[] {
  const [head, ...body] = table;
  if (!head) return [];
  return body.map((cells) => Object.fromEntries(head.map((h, i) => [h.trim(), (cells[i] ?? "").trim()])) as AwinRow);
}

/** Chiave di confronto per i nomi: minuscole, senza accenti, formati e simboli */
export function nameKey(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\b\d+([.,]\d+)?\s?(ml|g|gr|oz|fl\.? ?oz|pz|pcs|ea)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** EAN valido (8 o 13 cifre), senza zeri iniziali di riempimento oltre i 13 */
export function cleanEan(s: string): string | null {
  const d = s.replace(/\D/g, "").replace(/^0+(?=\d{13}$)/, "");
  return d.length === 8 || d.length === 13 ? d : null;
}

/** Testo della descrizione: niente HTML, spazi in ordine */
export function cleanDescription(s: string): string | null {
  const t = s
    .replace(/<\s*(br|\/p|\/li|\/h\d)\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return t.length >= 40 ? t : null;
}

export interface CatalogProduct {
  id: string;
  ean: string | null;
  nome: string;
  brand: string | null;
}

/**
 * Abbina una riga del feed a un nostro prodotto: prima per EAN, poi per marca + nome identici
 * (dopo la normalizzazione). Mai abbinamenti "simili": meglio nessun link che un prodotto sbagliato.
 */
export function makeMatcher(products: CatalogProduct[]) {
  const byEan = new Map<string, string>();
  const byName = new Map<string, string | null>();
  for (const p of products) {
    if (p.ean) byEan.set(p.ean, p.id);
    if (!p.brand) continue;
    const brand = nameKey(p.brand);
    const name = nameKey(p.nome);
    const key = `${brand}|${name.startsWith(`${brand} `) ? name.slice(brand.length + 1) : name}`;
    // Due nostri prodotti con lo stesso nome: ambiguo, non si abbina per nome
    byName.set(key, byName.has(key) ? null : p.id);
  }
  return (row: AwinRow): string | null => {
    const ean = cleanEan(row.ean ?? "");
    if (ean && byEan.has(ean)) return byEan.get(ean)!;
    if (!row.brand_name) return null;
    const brand = nameKey(row.brand_name);
    const name = nameKey(row.product_name);
    const key = `${brand}|${name.startsWith(`${brand} `) ? name.slice(brand.length + 1) : name}`;
    return byName.get(key) ?? null;
  };
}
