/**
 * Test di integrazione sul database (npm run db:local + migrazioni).
 * Saltati automaticamente se il database non è raggiungibile.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db/prisma";
import { buildSearchText } from "@/lib/catalog/attributes";
import { searchProducts } from "@/lib/search/search";
import { recomputeUserStats, regenerateSummary } from "@/lib/reviews/service";
import type { LlmClient } from "@/lib/ai/llm";

const PREFIX = "itest-";
let dbAvailable = false;
try {
  await prisma.$queryRaw`SELECT 1`;
  dbAvailable = true;
} catch {
  dbAvailable = false;
}

const users = [1, 2, 3, 4, 5, 6].map((i) => `11111111-1111-4111-8111-00000000000${i}`);

async function cleanup() {
  await prisma.review.deleteMany({ where: { userId: { in: users } } });
  await prisma.profile.deleteMany({ where: { userId: { in: users } } });
  await prisma.product.deleteMany({ where: { slug: { startsWith: PREFIX } } });
  await prisma.brand.deleteMany({ where: { slug: { startsWith: PREFIX } } });
}

describe.skipIf(!dbAvailable)("database", () => {
  let productId = "";

  beforeAll(async () => {
    await cleanup();
    const brand = await prisma.brand.create({ data: { nome: "Zyxbrand", slug: `${PREFIX}zyxbrand` } });
    const p = await prisma.product.create({
      data: {
        nome: "Siero Niacinamide Qwertyx",
        slug: `${PREFIX}siero`,
        brandId: brand.id,
        tags: ["pelle-grassa"],
        senzaProfumo: true,
        searchText: buildSearchText("Zyxbrand", "Siero Niacinamide Qwertyx"),
      },
    });
    productId = p.id;
    await prisma.product.create({
      data: {
        nome: "Crema Qwertyx In Attesa",
        slug: `${PREFIX}attesa`,
        brandId: brand.id,
        stato: "in_attesa",
        searchText: buildSearchText("Zyxbrand", "Crema Qwertyx In Attesa"),
      },
    });
    for (const u of users) await prisma.profile.create({ data: { userId: u, nome: "T" } });
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  it("trova il prodotto con errori di battitura", async () => {
    for (const q of ["qwertyx", "Qwertix", "zyxbrand siero", "niacinamid qwertyx"]) {
      const hits = await searchProducts({ q });
      expect(hits.map((h) => h.slug), q).toContain(`${PREFIX}siero`);
    }
  });

  it("non mostra prodotti in attesa di moderazione", async () => {
    const hits = await searchProducts({ q: "qwertyx in attesa" });
    expect(hits.map((h) => h.slug)).not.toContain(`${PREFIX}attesa`);
  });

  it("applica i filtri pelle e senza profumo", async () => {
    expect((await searchProducts({ q: "qwertyx", pelle: "pelle-secca" })).length).toBe(0);
    expect((await searchProducts({ q: "qwertyx", pelle: "pelle-grassa", senzaProfumo: true })).length).toBe(1);
  });

  it("non genera riassunti sotto la soglia, poi li genera citando solo recensioni reali", async () => {
    const fake: LlmClient = {
      async generateJson() {
        const ids = (await prisma.review.findMany({ where: { productId }, select: { id: true } })).map((r) => r.id);
        return {
          pro: [{ testo: "Riduce il lucido", fonti: ids.slice(0, 3) }, { testo: "Inventato", fonti: ["nope"] }],
          contro: [{ testo: "Pipetta scomoda", fonti: [ids[0]] }],
          difetti_lungo_termine: [{ testo: "Si ossida", fonti: [ids[1]] }],
        };
      },
    };

    for (const [i, u] of users.slice(0, 4).entries()) {
      await prisma.review.create({
        data: { productId, userId: u, voto: 4, testo: `Recensione di prova numero ${i} abbastanza lunga`, stato: "approvata", mesiUtilizzo: i },
      });
    }
    expect(await regenerateSummary(productId, fake)).toBe("insufficienti");

    await prisma.review.create({
      data: { productId, userId: users[4], voto: 5, testo: "Quinta recensione di prova abbastanza lunga", stato: "approvata", mesiUtilizzo: 6 },
    });
    expect(await regenerateSummary(productId, fake)).toBe("generato");

    const s = await prisma.summary.findUniqueOrThrow({ where: { productId } });
    expect(s.pro).toEqual([{ testo: "Riduce il lucido", n: 3 }]);
    expect(s.nRecensioni).toBe(5);

    // Una recensione rifiutata → sotto soglia → il riassunto sparisce
    await prisma.review.updateMany({ where: { userId: users[4] }, data: { stato: "rifiutata" } });
    expect(await regenerateSummary(productId, fake)).toBe("rimosso");
    expect(await prisma.summary.findUnique({ where: { productId } })).toBeNull();
  });

  it("ricalcola punti e badge", async () => {
    await prisma.review.updateMany({ where: { userId: users[0] }, data: { verificata: true } });
    await recomputeUserStats(users[0]);
    const p = await prisma.profile.findUniqueOrThrow({ where: { userId: users[0] } });
    expect(p.punti).toBe(30);
    expect(p.badge).toEqual(["prima-recensione", "acquisto-verificato"]);
  });
});
