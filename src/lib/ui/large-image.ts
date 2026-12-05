/**
 * Indirizzo di una versione più grande della stessa foto, quando il sito di origine la offre.
 * Se non esiste, chi la usa torna alla foto normale (onError).
 */
export function largeImageUrl(src: string): string {
  try {
    const u = new URL(src);
    // Shopify ridimensiona con ?width=
    if (u.searchParams.has("width")) {
      u.searchParams.set("width", "1600");
      return u.toString();
    }
    // Open Beauty/Food Facts: front_it.12.400.jpg → front_it.12.full.jpg
    if (/openbeautyfacts|openfoodfacts/.test(u.hostname)) return src.replace(/\.(100|200|400)\.jpg$/, ".full.jpg");
    // YesStyle: s_/m_/l_p0123.jpg (fino a 320 px) → xl_p0123.jpg (500 px)
    if (/cloudfront\.net$/.test(u.hostname) && /\/[sml]_p[^/]+$/i.test(u.pathname))
      return src.replace(/\/[sml]_(p[^/]+)$/i, "/xl_$1");
  } catch {
    // indirizzo relativo o non valido: va bene quello che c'è
  }
  return src;
}
