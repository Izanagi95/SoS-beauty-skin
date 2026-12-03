/**
 * Calcola le impronte visive (CLIP) delle foto prodotto, usate per riconoscere una confezione
 * dall'aspetto. Rifà solo quelle mancanti, di foto cambiate o di un modello diverso.
 *
 *   npm run impronte-foto                 # tutte quelle da fare
 *   npm run impronte-foto -- --limit 200  # al massimo 200 (prove)
 */
import "dotenv/config";
import { prisma } from "../src/lib/db/prisma";
import { CLIP_MODEL_TAG, clip, toBytes } from "../src/lib/vision/clip";

const UA = "SoSBeautySkin/0.1 (impronte foto catalogo)";
const CONCURRENCY = 4;

async function main() {
  const args = process.argv.slice(2);
  const limit = args.includes("--limit") ? Number(args[args.indexOf("--limit") + 1]) : undefined;

  const todo = await prisma.$queryRaw<{ id: string; immagine_url: string }[]>`
    SELECT p.id, p.immagine_url
    FROM products p
    LEFT JOIN product_image_embeddings e ON e.product_id = p.id
    WHERE p.stato = 'approvata' AND p.immagine_url IS NOT NULL
      AND (e.product_id IS NULL OR e.immagine_url <> p.immagine_url OR e.modello <> ${CLIP_MODEL_TAG})
    ORDER BY p.creato_il
  `;
  const list = limit ? todo.slice(0, limit) : todo;
  console.log(`Foto da elaborare: ${list.length}`);
  const model = await clip();

  let done = 0;
  let failed = 0;
  let next = 0;
  async function worker() {
    while (next < list.length) {
      const { id, immagine_url } = list[next++];
      try {
        const res = await fetch(immagine_url, {
          headers: { "user-agent": UA },
          signal: AbortSignal.timeout(20_000),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const v = await model.embed(await res.blob());
        const data = { modello: CLIP_MODEL_TAG, vettore: toBytes(v), immagineUrl: immagine_url };
        await prisma.productImageEmbedding.upsert({
          where: { productId: id },
          update: data,
          create: { productId: id, ...data },
        });
        done++;
      } catch {
        failed++; // foto rimossa o non raggiungibile: si riprova al prossimo giro
      }
      if ((done + failed) % 100 === 0) console.log(`… ${done} fatte, ${failed} non riuscite`);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  console.log(`Fatto: ${done} impronte calcolate, ${failed} foto non raggiungibili.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
