-- Popolarità sul negozio di origine (recensioni e voto medio), per la pagina "Di tendenza"
ALTER TABLE "products" ADD COLUMN "recensioni_esterne" INTEGER;
ALTER TABLE "products" ADD COLUMN "voto_esterno" DOUBLE PRECISION;
CREATE INDEX "products_recensioni_esterne_idx" ON "products"("recensioni_esterne" DESC);
