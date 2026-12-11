/**
 * Traduce le recensioni approvate che non hanno ancora una traduzione (quelle nuove vengono
 * tradotte da sole all'approvazione). Si può rilanciare: riprende da quelle mancanti.
 *
 *   npm run traduci-recensioni
 */
import "dotenv/config";
import { prisma } from "../src/lib/db/prisma";
import { Prisma } from "../src/generated/prisma/client";
import { translateReview } from "../src/lib/reviews/translate";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const todo = await prisma.review.findMany({
    where: { stato: "approvata", traduzioni: { equals: Prisma.DbNull } },
    select: { id: true },
  });
  console.log(`${todo.length} recensioni da tradurre`);
  let ok = 0;
  for (const r of todo) {
    try {
      if (await translateReview(r.id)) ok++;
    } catch (e) {
      const msg = String(e);
      console.warn(`${r.id}: ${msg.slice(0, 150)}`);
      if (msg.includes(" 429")) break; // quota di Gemini finita: rilanciare più tardi
    }
    await sleep(4500);
  }
  console.log(`Fatto: ${ok} tradotte`);
  await prisma.$disconnect();
}

main();
