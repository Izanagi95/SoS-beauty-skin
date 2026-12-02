/**
 * Rigenera i riassunti IA di tutti i prodotti con abbastanza recensioni approvate.
 *   npm run summaries
 */
import "dotenv/config";
import { prisma } from "../src/lib/db/prisma";
import { MIN_REVIEWS_FOR_SUMMARY } from "../src/lib/env";
import { regenerateSummary } from "../src/lib/reviews/service";

async function main() {
  const groups = await prisma.review.groupBy({
    by: ["productId"],
    where: { stato: "approvata" },
    _count: { _all: true },
  });
  const eligible = groups.filter((g) => g._count._all >= MIN_REVIEWS_FOR_SUMMARY);
  console.log(`${eligible.length} prodotti con almeno ${MIN_REVIEWS_FOR_SUMMARY} recensioni.`);
  for (const g of eligible) {
    const outcome = await regenerateSummary(g.productId);
    console.log(`${g.productId}: ${outcome}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
