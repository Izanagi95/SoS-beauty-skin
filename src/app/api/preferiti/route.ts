import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

/** Stato del cuore nella scheda prodotto: GET /api/preferiti?prodotto=<id> (la pagina resta cacheabile). */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  const productId = req.nextUrl.searchParams.get("prodotto") ?? "";
  const saved =
    !!user &&
    /^[0-9a-f-]{36}$/i.test(productId) &&
    !!(await prisma.favorite.findUnique({ where: { userId_productId: { userId: user.id, productId } } }));
  return Response.json({ logged: !!user, saved }, { headers: { "cache-control": "private, no-store" } });
}
