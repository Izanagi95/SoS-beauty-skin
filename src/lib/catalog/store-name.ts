/** Nome leggibile del negozio dall'indirizzo di una sua pagina. */
export function storeName(url: string | null): string {
  try {
    const host = new URL(url ?? "").hostname.replace(/^www\./, "");
    if (host === "yesstyle.com") return "YesStyle";
    if (host === "bloomingkoco.com") return "Blooming Koco";
    return host;
  } catch {
    return "negozio";
  }
}
