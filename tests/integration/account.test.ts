import { existsSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db/prisma";
import { deleteAccount, exportUserData } from "@/lib/account/service";
import { saveFile } from "@/lib/storage";

let dbAvailable = false;
try {
  await prisma.$queryRaw`SELECT 1`;
  dbAvailable = true;
} catch {
  dbAvailable = false;
}

const USER = "22222222-2222-4222-8222-000000000001";
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

describe.skipIf(!dbAvailable)("account", () => {
  afterAll(async () => {
    await prisma.review.deleteMany({ where: { userId: USER } });
    await prisma.profile.deleteMany({ where: { userId: USER } });
    await prisma.product.deleteMany({ where: { slug: { startsWith: "acctest-" } } });
    await prisma.$disconnect();
  });

  it("esporta e poi elimina tutti i dati personali, file compresi", async () => {
    await prisma.profile.create({ data: { userId: USER, email: "privacy@test.local", nome: "Utente X" } });
    const product = await prisma.product.create({
      data: { nome: "Prodotto account test", slug: "acctest-1", searchText: "prodotto account test" },
    });
    const added = await prisma.product.create({
      data: { nome: "Aggiunto da utente", slug: "acctest-2", searchText: "aggiunto", creatoDa: USER },
    });
    const review = await prisma.review.create({
      data: { productId: product.id, userId: USER, voto: 4, testo: "Testo recensione per test privacy", stato: "approvata" },
    });
    const key = await saveFile("scontrini", new File([PNG], "s.png", { type: "image/png" }), USER, true);
    await prisma.receipt.create({ data: { reviewId: review.id, filePath: key } });
    const filePath = path.resolve("uploads", "scontrini", key);
    expect(existsSync(filePath)).toBe(true);

    const exported = await exportUserData(USER);
    expect(exported?.profilo.email).toBe("privacy@test.local");
    expect(exported?.recensioni).toHaveLength(1);
    expect(exported?.prodottiAggiunti).toHaveLength(1);
    // L'export non espone il percorso interno del file
    expect(JSON.stringify(exported)).not.toContain(key);

    const res = await deleteAccount(USER);
    expect(res.productSlugs).toEqual(["acctest-1"]);

    expect(existsSync(filePath)).toBe(false);
    expect(await prisma.profile.findUnique({ where: { userId: USER } })).toBeNull();
    expect(await prisma.review.count({ where: { userId: USER } })).toBe(0);
    expect(await prisma.receipt.count({ where: { reviewId: review.id } })).toBe(0);
    // Il prodotto aggiunto resta, ma senza legame con l'utente
    expect((await prisma.product.findUniqueOrThrow({ where: { id: added.id } })).creatoDa).toBeNull();
    expect(await exportUserData(USER)).toBeNull();
  });
});
