import type { NextRequest } from "next/server";
import { MIN_QUERY_LENGTH, normalizeQuery } from "@/lib/search/normalize";
import { searchProducts } from "@/lib/search/search";
import { clientIp, rateLimit } from "@/lib/security";

/** Autocompletamento: GET /api/search?q=crem */
export async function GET(req: NextRequest) {
  if (!rateLimit(`search:${clientIp(req.headers)}`, 120, 60_000)) {
    return Response.json({ results: [] }, { status: 429 });
  }
  const q = (req.nextUrl.searchParams.get("q") ?? "").slice(0, 100);
  if (normalizeQuery(q).length < MIN_QUERY_LENGTH) return Response.json({ results: [] });

  const hits = await searchProducts({ q, limit: 8 });
  return Response.json(
    {
      results: hits.map((h) => ({
        slug: h.slug,
        nome: h.nome,
        brand: h.brand,
        immagineUrl: h.immagineUrl,
        votoMedio: h.votoMedio,
      })),
    },
    { headers: { "cache-control": "public, max-age=60, s-maxage=300" } },
  );
}
