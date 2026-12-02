/**
 * Negozi ammessi (whitelist). Nessun marketplace aperto.
 * Se un negozio ha un merchant ID Awin e AWIN_PUBLISHER_ID è impostato, il link diventa di affiliazione.
 */
export interface Store {
  id: string;
  nome: string;
  /** URL di ricerca: {q} viene sostituito con la query */
  searchUrl: string;
  awinMerchantId?: string;
}

export const STORES: Store[] = [
  { id: "douglas", nome: "Douglas", searchUrl: "https://www.douglas.it/it/search?q={q}" },
  { id: "sephora", nome: "Sephora", searchUrl: "https://www.sephora.it/ricerca?q={q}" },
  { id: "notino", nome: "Notino", searchUrl: "https://www.notino.it/search.asp?exps={q}" },
  { id: "lookfantastic", nome: "Lookfantastic", searchUrl: "https://www.lookfantastic.it/search?q={q}" },
  {
    id: "yesstyle",
    nome: "YesStyle",
    searchUrl: "https://www.yesstyle.com/it/list.html?q={q}",
    awinMerchantId: "25699",
  },
  { id: "farmacia", nome: "Farmacia online (Farmasave)", searchUrl: "https://www.farmasave.it/ricerca?q={q}" },
];

export function getStore(id: string): Store | undefined {
  return STORES.find((s) => s.id === id);
}

export function storeSearchUrl(store: Store, query: string): string {
  return store.searchUrl.replace("{q}", encodeURIComponent(query));
}

/** Avvolge un URL nel deep link Awin, se configurato. */
export function affiliateUrl(url: string, store: Store | undefined, awinPublisherId: string): string {
  if (!store?.awinMerchantId || !awinPublisherId) return url;
  const p = new URLSearchParams({
    awinmid: store.awinMerchantId,
    awinaffid: awinPublisherId,
    ued: url,
  });
  return `https://www.awin1.com/cread.php?${p}`;
}
