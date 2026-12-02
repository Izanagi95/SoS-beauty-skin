import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db/prisma";
import { env } from "@/lib/env";

// Generata a richiesta (il build non ha bisogno del database)
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, brands] = await Promise.all([
    prisma.product.findMany({ where: { stato: "approvata" }, select: { slug: true, creatoIl: true }, take: 45000 }),
    prisma.brand.findMany({ where: { products: { some: { stato: "approvata" } } }, select: { slug: true } }),
  ]);
  const base = env.siteUrl.replace(/\/$/, "");
  return [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/come-funziona`, changeFrequency: "monthly", priority: 0.3 },
    ...brands.map((b) => ({ url: `${base}/brand/${b.slug}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...products.map((p) => ({
      url: `${base}/prodotto/${p.slug}`,
      lastModified: p.creatoIl,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
