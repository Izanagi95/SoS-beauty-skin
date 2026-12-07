/**
 * Filtra i link della pagina elenco di un rivenditore (es. YesStyle) prima di aprirli:
 * l'indirizzo contiene già marca, nome e formato ("/en/aestura-ato-barrier-365-cream-80ml/info.html/pid.1"),
 * quindi si possono scartare senza scaricarli le altre marche, i set e i doppioni in altri formati.
 */

const compact = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Set, bundle e kit: non sono un singolo prodotto da recensire. */
const BUNDLE = /(^|-)(set|bundle|kit|duo|trio|\d+pcs?|\d+-?pack|special-edition-set)(-|$)/;

/** Il nome del prodotto senza formato, mini/jumbo, anno o "renewal": la chiave per riconoscere i doppioni. */
export function productKey(slug: string): string {
  return slug
    .replace(/-\d+(\.\d+)?(ml|g|oz|ea|pcs?|sheets?|patches|p)\b/g, "")
    .replace(/-(mini|jumbo|refill|travel|trial|big|large|special|limited)\b/g, "")
    .replace(/-(20\d\d|renewal|renew|new|upgraded|version|ver)\b/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Dai link `/en/<slug>/info.html/pid.<n>` tiene solo quelli della marca (lo slug inizia col suo nome),
 * scarta i set e tiene un solo formato per prodotto. Se nessun link inizia col nome della marca
 * (marca scritta diversamente nell'indirizzo) li tiene tutti: ci pensa poi il controllo sulla pagina.
 */
export interface Popularity {
  recensioni: number;
  /** Voto medio da 0 a 5, se la lista lo mostra */
  voto: number | null;
}

/**
 * Recensioni e voto di ogni prodotto nella pagina elenco di YesStyle. Ogni prodotto è un
 * `<a class="…itemContainer" href="…/pid.N">` che contiene le stelle (`…_colored" style="width:95px"`,
 * 100px = 5 stelle) e il numero di recensioni (`…reviewCount">3,168<`).
 */
export function parseListPopularity(html: string): Map<string, Popularity> {
  const out = new Map<string, Popularity>();
  for (const part of html.split(/<a\s+class="[^"]*itemContainer/).slice(1)) {
    const pid = part.match(/\/info\.html\/pid\.(\d+)/)?.[1];
    const count = part.match(/reviewCount[^"]*">\s*([\d.,]+)\s*</)?.[1];
    if (!pid || !count || out.has(pid)) continue;
    const recensioni = Number(count.replace(/[.,]/g, ""));
    if (!Number.isFinite(recensioni)) continue;
    const width = Number(part.match(/_colored"\s+style="width:\s*([\d.]+)px/)?.[1]);
    const voto = Number.isFinite(width) && width > 0 ? Math.round(Math.min(width, 100) / 2) / 10 : null;
    out.set(pid, { recensioni, voto });
  }
  return out;
}

/**
 * Prezzo in euro di ogni prodotto nella pagina elenco ("18,09 €" è il prezzo attuale, il secondo
 * è quello pieno prima dello sconto). Solo euro: con altre valute non salviamo niente.
 */
export function parseListPrices(html: string): Map<string, number> {
  const out = new Map<string, number>();
  for (const part of html.split(/<a\s+class="[^"]*itemContainer/).slice(1)) {
    const pid = part.match(/\/info\.html\/pid\.(\d+)/)?.[1];
    const price = part.match(/>\s*(\d{1,3}(?:\.\d{3})*,\d{2})\s*(?:€|&euro;)\s*</)?.[1];
    if (!pid || !price || out.has(pid)) continue;
    const n = Number(price.replace(/\./g, "").replace(",", "."));
    if (n > 0) out.set(pid, n);
  }
  return out;
}

/** La popolarità di un prodotto è la più alta tra i suoi formati (80ml, mini, jumbo…). */
export function groupPopularity(pids: string[], pop: Map<string, Popularity>): Popularity | null {
  let best: Popularity | null = null;
  for (const pid of pids) {
    const p = pop.get(pid);
    if (p && (!best || p.recensioni > best.recensioni)) best = p;
  }
  return best;
}

export function filterListLinks(
  hrefs: string[],
  brandNames: string[],
): { slug: string; pid: string; pids: string[] }[] {
  const items = new Map<string, { slug: string; pid: string }>();
  for (const h of hrefs) {
    const m = h.match(/\/([^/]+)\/info\.html\/pid\.(\d+)/);
    if (m && !items.has(m[2])) items.set(m[2], { slug: m[1].toLowerCase(), pid: m[2] });
  }
  const all = [...items.values()];
  const prefixes = brandNames.map(compact).filter(Boolean);
  const ofBrand = all.filter((it) => prefixes.some((p) => compact(it.slug).startsWith(p)));
  const pool = ofBrand.length ? ofBrand : all;
  // Un gruppo per prodotto: il primo formato si apre, gli altri servono per la popolarità
  const groups = new Map<string, { slug: string; pid: string; pids: string[] }>();
  for (const it of pool) {
    if (BUNDLE.test(it.slug)) continue;
    const key = productKey(it.slug);
    const g = groups.get(key);
    if (g) g.pids.push(it.pid);
    else groups.set(key, { ...it, pids: [it.pid] });
  }
  return [...groups.values()];
}
