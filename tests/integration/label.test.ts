import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db/prisma";
import { matchLabel } from "@/lib/search/label";

let dbAvailable = false;
try {
  await prisma.$queryRaw`SELECT 1`;
  dbAvailable = true;
} catch {
  dbAvailable = false;
}

describe.skipIf(!dbAvailable)("riconoscimento etichetta", () => {
  afterAll(async () => {
    await prisma.product.deleteMany({ where: { slug: { startsWith: "labeltest-" } } });
    await prisma.brand.deleteMany({ where: { slug: "labeltest-brand" } });
    await prisma.$disconnect();
  });

  it("trova il prodotto dal testo sporco letto sull'etichetta", async () => {
    const brand = await prisma.brand.create({
      data: { nome: "Zyntheria", slug: "labeltest-brand" },
    });
    await prisma.product.create({
      data: {
        nome: "Siero Notturno Rigenerante",
        slug: "labeltest-1",
        brandId: brand.id,
        searchText: "zyntheria siero notturno rigenerante",
      },
    });
    // OCR di una confezione aperta: errori di lettura, ingredienti, formato
    const ocr =
      "ZYNTHERlA\nSIERO NOTTURN0 RIGENERANTE\n30 ml Ingredients: aqua, glycerin, niacinamide";
    const { candidati: res } = await matchLabel(ocr);
    expect(res[0]?.slug).toBe("labeltest-1");
    expect((await matchLabel("scatola vuota senza scritte utili")).candidati).not.toContainEqual(
      expect.objectContaining({ slug: "labeltest-1" }),
    );
  });
});
