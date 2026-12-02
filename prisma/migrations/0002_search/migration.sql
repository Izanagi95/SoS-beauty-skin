-- Ricerca tollerante agli errori di battitura (usata in M3)
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE INDEX IF NOT EXISTS products_nome_trgm_idx ON "products" USING gin (lower("nome") gin_trgm_ops);
CREATE INDEX IF NOT EXISTS brands_nome_trgm_idx   ON "brands"   USING gin (lower("nome") gin_trgm_ops);
