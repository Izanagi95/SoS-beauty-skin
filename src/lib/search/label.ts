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
/** Tra questa soglia e la precedente il prodotto è proposto come "forse". */
export const WEAK_LABEL_SCORE = 0.34;

/**
 * Trova i prodotti il cui nome (brand + nome) compare nel testo letto sull'etichetta.
 * word_similarity(nome, testo) misura quanto il nome del prodotto è contenuto nel testo,
 * quindi tollera testo in più (ingredienti, slogan) ed errori di lettura.
 */
export async function matchLabel(
  raw: string,
  limit = 5,
): Promise<{ candidati: LabelMatch[]; incerti: boolean }> {
  const text = cleanLabelText(raw);
  if (text.length < 4) return { candidati: [], incerti: false };

  const rows = await prisma.$queryRaw<
    {
      slug: string;
      nome: string;
      brand: string | null;
      immagine_url: string | null;
      score: number;
    }[]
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
  const map = (r: (typeof rows)[number]) => ({
    slug: r.slug,
    nome: r.nome,
    brand: r.brand,
    immagineUrl: r.immagine_url,
    score: r.score,
  });
  const sicuri = rows.filter((r) => r.score >= MIN_LABEL_SCORE);
  if (sicuri.length) return { candidati: sicuri.map(map), incerti: false };
  // Nessuna corrispondenza sicura: proponi comunque i più vicini, dicendo che sono incerti
  const deboli = rows.filter((r) => r.score >= WEAK_LABEL_SCORE).slice(0, 3);
  return { candidati: deboli.map(map), incerti: deboli.length > 0 };
}
