import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { cleanLabelText } from "./label-text";

export interface LabelMatch {
  slug: string;
  nome: string;
  brand: string | null;
  immagineUrl: string | null;
  score: number;
}

/** Sotto questa soglia il prodotto non viene proposto. */
export const MIN_LABEL_SCORE = 0.45;

/**
 * Trova i prodotti il cui nome (brand + nome) compare nel testo letto sull'etichetta.
 * word_similarity(nome, testo) misura quanto il nome del prodotto è contenuto nel testo,
 * quindi tollera testo in più (ingredienti, slogan) ed errori di lettura.
 */
export async function matchLabel(raw: string, limit = 5): Promise<LabelMatch[]> {
  const text = cleanLabelText(raw);
  if (text.length < 4) return [];

  const rows = await prisma.$queryRaw<
    { slug: string; nome: string; brand: string | null; immagine_url: string | null; score: number }[]
  >(Prisma.sql`
    SELECT p.slug, p.nome, b.nome AS brand, p.immagine_url,
      (word_similarity(p.search_text, ${text})
        + CASE WHEN b.nome IS NOT NULL AND length(b.nome) >= 3
               AND ${" " + text + " "} LIKE '% ' || lower(unaccent(b.nome)) || ' %' THEN 0.15 ELSE 0 END
      )::float AS score
    FROM products p
    LEFT JOIN brands b ON b.id = p.brand_id
    WHERE p.stato = 'approvata' AND word_similarity(p.search_text, ${text}) > 0.3
    ORDER BY score DESC
    LIMIT ${limit}
  `);
  return rows
    .filter((r) => r.score >= MIN_LABEL_SCORE)
    .map((r) => ({ slug: r.slug, nome: r.nome, brand: r.brand, immagineUrl: r.immagine_url, score: r.score }));
}
