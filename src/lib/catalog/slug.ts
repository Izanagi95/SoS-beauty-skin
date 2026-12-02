import { normalizeQuery } from "@/lib/search/normalize";

export function slugify(text: string): string {
  return normalizeQuery(text)
    .replace(/['\s]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

/** Slug univoco per prodotto: brand + nome + suffisso EAN (o casuale). */
export function productSlug(brand: string | null, nome: string, ean?: string | null): string {
  const base = slugify([brand, nome].filter(Boolean).join(" ")) || "prodotto";
  const suffix = ean ? ean.slice(-6) : Math.random().toString(36).slice(2, 8);
  return `${base}-${suffix}`;
}
