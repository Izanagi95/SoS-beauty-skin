import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { readStoredFile, type Bucket } from "@/lib/storage";

/**
 * /api/files/prodotti/...  → foto prodotto (pubbliche)
 * /api/files/scontrini/... → solo proprietario o admin
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/files/[...path]">) {
  const [bucket, ...rest] = (await ctx.params).path;
  const key = rest.join("/");
  if ((bucket !== "prodotti" && bucket !== "scontrini") || !key) {
    return new Response("Non trovato", { status: 404 });
  }

  if (bucket === "scontrini") {
    const user = await getCurrentUser();
    if (!user) return new Response("Non autorizzato", { status: 401 });
    if (!user.isAdmin) {
      const receipt = await prisma.receipt.findFirst({
        where: { filePath: key, review: { userId: user.id } },
        select: { id: true },
      });
      if (!receipt) return new Response("Non autorizzato", { status: 403 });
    }
  }

  const file = await readStoredFile(bucket as Bucket, key);
  if (!file) return new Response("Non trovato", { status: 404 });
  return new Response(new Uint8Array(file.bytes), {
    headers: {
      "content-type": file.type,
      "cache-control": bucket === "prodotti" ? "public, max-age=31536000, immutable" : "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
