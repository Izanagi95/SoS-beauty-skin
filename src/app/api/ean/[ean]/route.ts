import { cleanEan, isValidEan } from "@/lib/catalog/ean";
import { lookupEan } from "@/lib/catalog/lookup";
import { clientIp, rateLimit } from "@/lib/security";

/** GET /api/ean/3337875597197 → { status: "trovato", slug } | { status: "non_trovato" } | ... */
export async function GET(req: Request, ctx: RouteContext<"/api/ean/[ean]">) {
  // Ogni codice sconosciuto genera una richiesta a Open Beauty Facts
  if (!rateLimit(`ean:${clientIp(req.headers)}`, 30, 60_000)) {
    return Response.json({ status: "troppe_richieste" }, { status: 429 });
  }
  const ean = cleanEan((await ctx.params).ean);
  if (!isValidEan(ean)) return Response.json({ status: "non_valido" }, { status: 400 });
  return Response.json(await lookupEan(ean));
}
