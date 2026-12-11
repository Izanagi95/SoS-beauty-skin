-- Lingua della recensione e traduzioni automatiche (per il sito in italiano e in inglese)
ALTER TABLE "reviews" ADD COLUMN "lingua" TEXT;
ALTER TABLE "reviews" ADD COLUMN "traduzioni" JSONB;
