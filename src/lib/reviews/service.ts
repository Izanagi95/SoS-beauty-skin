import "server-only";
import { prisma } from "@/lib/db/prisma";
import { features, MIN_REVIEWS_FOR_SUMMARY } from "@/lib/env";
import { buildSummaryPrompt, llmSummarySchema, validateSummary } from "@/lib/ai/summary";
import { geminiClient, type LlmClient } from "@/lib/ai/llm";
import { computeBadges, computePoints } from "./badges";

/** Ricalcola punti e badge di un utente dai dati reali. */
export async function recomputeUserStats(userId: string) {
  const [recensioniApprovate, recensioniVerificate, prodottiAggiunti] = await Promise.all([
    prisma.review.count({ where: { userId, stato: "approvata" } }),
    prisma.review.count({ where: { userId, stato: "approvata", verificata: true } }),
    prisma.product.count({ where: { creatoDa: userId, stato: "approvata" } }),
  ]);
  const stats = { recensioniApprovate, recensioniVerificate, prodottiAggiunti };
  await prisma.profile.update({
    where: { userId },
    data: { punti: computePoints(stats), badge: computeBadges(stats) },
  });
}

export type SummaryOutcome = "generato" | "rimosso" | "insufficienti" | "ia_disattivata";

/**
 * Rigenera il riassunto IA di un prodotto.
 * Sotto la soglia minima di recensioni approvate il riassunto viene rimosso: mai contenuti inventati.
 */
export async function regenerateSummary(productId: string, llm: LlmClient = geminiClient): Promise<SummaryOutcome> {
  const reviews = await prisma.review.findMany({
    where: { productId, stato: "approvata" },
    orderBy: [{ verificata: "desc" }, { creatoIl: "desc" }],
    take: 80,
  });

  if (reviews.length < MIN_REVIEWS_FOR_SUMMARY) {
    const { count } = await prisma.summary.deleteMany({ where: { productId } });
    return count ? "rimosso" : "insufficienti";
  }
  if (!features.ai && llm === geminiClient) return "ia_disattivata";

  const product = await prisma.product.findUniqueOrThrow({ where: { id: productId }, include: { brand: true } });
  const nome = [product.brand?.nome, product.nome].filter(Boolean).join(" ");
  const raw = llmSummarySchema.parse(await llm.generateJson(buildSummaryPrompt(nome, reviews)));
  const s = validateSummary(raw, reviews);

  const data = {
    pro: s.pro as object[],
    contro: s.contro as object[],
    difetti: s.difetti as object[],
    nRecensioni: reviews.length,
    generatoIl: new Date(),
  };
  await prisma.summary.upsert({ where: { productId }, update: data, create: { productId, ...data } });
  return "generato";
}
