import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { normalizeQuery } from "./normalize";
import { concernPgRegex, type Concern } from "@/lib/catalog/concerns";
import type { Lang } from "@/lib/i18n/locales";

export const SORTS = {
  rilevanza: "Più pertinenti",
  voto: "Voto verificato più alto",
  difetti: "Meno difetti segnalati",
  qualita_prezzo: "Miglior rapporto qualità-prezzo",
  prezzo: "Prezzo più basso",
} as const;
export type Sort = keyof typeof SORTS;
const SORTS_EN: Record<Sort, string> = {
  rilevanza: "Most relevant",
  voto: "Highest verified rating",
  difetti: "Fewest reported flaws",
  qualita_prezzo: "Best value for money",
  prezzo: "Lowest price",
};
/** Etichetta dell'ordinamento nella lingua giusta */
export const sortLabel = (id: Sort, lang: Lang) => (lang === "en" ? SORTS_EN[id] : SORTS[id]);

export interface SearchParams {
  q?: string;
  pelle?: string;
  senzaProfumo?: boolean;
  maxPrezzo?: number;
  brandId?: string;
  sort?: Sort;
  /** Solo prodotti con recensioni sul negozio di origine, i più recensiti prima (pagina "Di tendenza") */
  popolari?: boolean;
  categoria?: string;
  /** Problema della pelle (acne, macchie…): cercato in nome, ingredienti e descrizione */
  problema?: Concern;
  /** Almeno uno di questi problemi (prodotti simili) */
  problemi?: Concern[];
  /** Tipo di prodotto (per i prodotti simili): regex Postgres che il nome deve e non deve rispettare */
  tipo?: { si: string; no: string | null };
  /** Prodotto da escludere (quello che si sta guardando) */
  escludiId?: string;
  limit?: number;
  offset?: number;
}

export interface SearchHit {
  id: string;
  slug: string;
  nome: string;
  brand: string | null;
  brandSlug: string | null;
  immagineUrl: string | null;
  votoMedio: number | null;
  nRecensioni: number;
  nVerificate: number;
  nDifetti: number | null;
  prezzoMin: number | null;
  score: number;
  /** Popolarità sul negozio da cui è importato: recensioni, voto e nome del negozio */
  esterne: { recensioni: number; voto: number | null; negozio: string } | null;
}

export { storeName } from "@/lib/catalog/store-name";
import { storeName } from "@/lib/catalog/store-name";

/**
 * Ricerca tollerante agli errori: word_similarity di pg_trgm sul testo normalizzato
 * (brand + nome), più corrispondenza per prefisso/sottostringa.
 */
export async function searchProducts(p: SearchParams): Promise<SearchHit[]> {
  const q = normalizeQuery(p.q ?? "");
  const limit = Math.min(p.limit ?? 24, 100);
  const offset = Math.max(p.offset ?? 0, 0);
  const sort: Sort = p.sort ?? (q ? "rilevanza" : "voto");

  const where: Prisma.Sql[] = [Prisma.sql`p.stato = 'approvata'`];
  if (q) {
    where.push(
      // <% equivale a word_similarity(q, testo) >= soglia (0.4, impostata sotto) ma usa l'indice GIN
      Prisma.sql`(p.search_text LIKE ${"%" + q + "%"} OR ${q} <% p.search_text)`,
    );
  }
  // Schede vuote (né foto né ingredienti né descrizione): solo se cercate per nome, non nelle liste
  if (!q) where.push(Prisma.sql`(p.immagine_url IS NOT NULL OR p.ingredienti IS NOT NULL OR p.descrizione IS NOT NULL)`);
  if (p.pelle) where.push(Prisma.sql`${p.pelle} = ANY(p.tags)`);
  if (p.senzaProfumo) where.push(Prisma.sql`p.senza_profumo = true`);
  if (p.maxPrezzo) where.push(Prisma.sql`o.prezzo_min <= ${p.maxPrezzo}`);
  if (p.brandId) where.push(Prisma.sql`p.brand_id = ${p.brandId}::uuid`);
  if (p.popolari) where.push(Prisma.sql`p.recensioni_esterne IS NOT NULL`);
  if (p.categoria) where.push(Prisma.sql`p.categoria = ${p.categoria}`);
  if (p.problema) {
    where.push(
      Prisma.sql`(p.nome || ' ' || coalesce(p.ingredienti, '') || ' ' || coalesce(p.descrizione, '')) ~* ${concernPgRegex(p.problema)}`,
    );
  }

  if (p.problemi?.length) {
    where.push(
      Prisma.sql`(p.nome || ' ' || coalesce(p.ingredienti, '') || ' ' || coalesce(p.descrizione, '')) ~* ${p.problemi.map((c) => `(${concernPgRegex(c)})`).join("|")}`,
    );
  }
  if (p.tipo) where.push(Prisma.sql`p.nome ~* ${p.tipo.si}`);
  if (p.tipo?.no) where.push(Prisma.sql`p.nome !~* ${p.tipo.no}`);
  if (p.escludiId) where.push(Prisma.sql`p.id <> ${p.escludiId}::uuid`);

  const score = q
    ? Prisma.sql`(word_similarity(${q}, p.search_text)
        + CASE WHEN p.search_text LIKE ${q + "%"} THEN 0.5 ELSE 0 END
        + CASE WHEN p.search_text LIKE ${"% " + q + "%"} THEN 0.3 ELSE 0 END)`
    : Prisma.sql`0`;

  // Quanto è completa la scheda: foto e negozio contano di più, poi descrizione, ingredienti e voto del negozio
  const completezza = Prisma.sql`(
    2 * (p.immagine_url IS NOT NULL)::int + 2 * (o.n > 0 OR p.fonte_url IS NOT NULL)::int
    + (p.descrizione IS NOT NULL)::int + (p.ingredienti IS NOT NULL)::int + (p.recensioni_esterne IS NOT NULL)::int)`;

  const orderBy: Record<Sort, Prisma.Sql> = {
    // Una piccola spinta alle schede complete, senza scavalcare una corrispondenza migliore del nome
    rilevanza: Prisma.sql`(${score} + 0.04 * ${completezza}) DESC, r.n DESC NULLS LAST`,
    // A parità di voto (o senza recensioni) prima le schede complete e i prodotti più recensiti sul negozio
    voto: Prisma.sql`r.media DESC NULLS LAST, r.n DESC NULLS LAST, ${completezza} DESC, p.recensioni_esterne DESC NULLS LAST, p.nome`,
    difetti: Prisma.sql`(s.n_difetti IS NULL), s.n_difetti ASC, r.media DESC NULLS LAST`,
    qualita_prezzo: Prisma.sql`(r.media IS NULL OR o.prezzo_min IS NULL), (r.media / NULLIF(o.prezzo_min, 0)) DESC`,
    prezzo: Prisma.sql`o.prezzo_min ASC NULLS LAST`,
  };

  const query = prisma.$queryRaw<
    (Omit<
      SearchHit,
      "votoMedio" | "prezzoMin" | "nRecensioni" | "nVerificate" | "nDifetti" | "score" | "esterne"
    > & {
      recensioni_esterne: number | null;
      voto_esterno: number | null;
      fonte_url: string | null;
      voto_medio: Prisma.Decimal | null;
      prezzo_min: Prisma.Decimal | null;
      n_recensioni: bigint | null;
      n_verificate: bigint | null;
      n_difetti: number | null;
      score: number;
    })[]
  >`
    SELECT p.id, p.slug, p.nome, b.nome AS brand, b.slug AS "brandSlug", p.immagine_url AS "immagineUrl",
           r.media AS voto_medio, r.n AS n_recensioni, r.nv AS n_verificate,
           s.n_difetti, o.prezzo_min, ${score}::float AS score,
           p.recensioni_esterne, p.voto_esterno, p.fonte_url
    FROM products p
    LEFT JOIN brands b ON b.id = p.brand_id
    LEFT JOIN LATERAL (
      SELECT round(avg(voto)::numeric, 2) AS media, count(*) AS n, count(*) FILTER (WHERE verificata) AS nv
      FROM reviews WHERE product_id = p.id AND stato = 'approvata'
    ) r ON true
    LEFT JOIN LATERAL (
      SELECT jsonb_array_length(contro) + jsonb_array_length(difetti) AS n_difetti
      FROM summaries WHERE product_id = p.id
    ) s ON true
    LEFT JOIN LATERAL (SELECT min(prezzo) AS prezzo_min, count(*) AS n FROM offers WHERE product_id = p.id) o ON true
    WHERE ${Prisma.join(where, " AND ")}
    ORDER BY ${p.popolari ? Prisma.sql`p.recensioni_esterne DESC, p.voto_esterno DESC NULLS LAST` : orderBy[sort]}, p.id
    LIMIT ${limit} OFFSET ${offset}
  `;
  // SET LOCAL vale solo dentro questa transazione: non tocca altre connessioni del pooler
  const rows = q
    ? (
        await prisma.$transaction([
          prisma.$executeRaw`SET LOCAL pg_trgm.word_similarity_threshold = 0.4`,
          query,
        ])
      )[1]
    : await query;

  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    nome: r.nome,
    brand: r.brand,
    brandSlug: r.brandSlug,
    immagineUrl: r.immagineUrl,
    votoMedio: r.voto_medio == null || Number(r.n_recensioni) === 0 ? null : Number(r.voto_medio),
    nRecensioni: Number(r.n_recensioni ?? 0),
    nVerificate: Number(r.n_verificate ?? 0),
    nDifetti: r.n_difetti,
    prezzoMin: r.prezzo_min == null ? null : Number(r.prezzo_min),
    score: r.score,
    esterne:
      r.recensioni_esterne == null
        ? null
        : { recensioni: r.recensioni_esterne, voto: r.voto_esterno, negozio: storeName(r.fonte_url) },
  }));
}
