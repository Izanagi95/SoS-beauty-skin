import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db/prisma";
import { env } from "@/lib/env";
import { localePath } from "@/lib/i18n/locales";

// Generata a richiesta (il build non ha bisogno del database)
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, brands] = await Promise.all([
    prisma.product.findMany({ where: { stato: "approvata" }, select: { slug: true, creatoIl: true }, take: 45000 }),
    prisma.brand.findMany({ where: { products: { some: { stato: "approvata" } } }, select: { slug: true } }),
  ]);
  const base = env.siteUrl.replace(/\/$/, "");
  // Una voce per pagina (indirizzo italiano) con la versione inglese come alternativa (hreflang):
  // così la sitemap resta sotto il limite di 50.000 indirizzi
  const entry = (path: string, extra: Omit<MetadataRoute.Sitemap[number], "url">) => ({
    url: `${base}${path}`,
    alternates: { languages: { it: `${base}${path}`, en: `${base}${localePath("en", path)}` } },
    ...extra,
  });
  return [
    entry("/", { changeFrequency: "daily", priority: 1 }),
    entry("/come-funziona", { changeFrequency: "monthly", priority: 0.3 }),
    entry("/privacy", { changeFrequency: "yearly", priority: 0.1 }),
    ...brands.map((b) => entry(`/brand/${b.slug}`, { changeFrequency: "weekly", priority: 0.6 })),
    ...products.map((p) =>
      entry(`/prodotto/${p.slug}`, { lastModified: p.creatoIl, changeFrequency: "weekly", priority: 0.8 }),
    ),
  ];
}
