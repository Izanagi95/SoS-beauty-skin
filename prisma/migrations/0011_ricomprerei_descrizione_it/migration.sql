-- "Lo ricompreresti?" nella recensione (null = non risposto)
ALTER TABLE "reviews" ADD COLUMN "ricomprerei" BOOLEAN;
-- Descrizione tradotta in italiano (l'originale resta in "descrizione")
ALTER TABLE "products" ADD COLUMN "descrizione_it" TEXT;
