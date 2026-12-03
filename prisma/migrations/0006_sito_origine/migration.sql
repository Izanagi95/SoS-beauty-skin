-- Prodotti importati dai siti ufficiali delle marche (es. K-beauty e J-beauty)
ALTER TYPE "ProductSource" ADD VALUE 'sito_brand';
ALTER TABLE "brands" ADD COLUMN "paese" TEXT;
ALTER TABLE "products" ADD COLUMN "fonte_url" TEXT;
CREATE UNIQUE INDEX "products_fonte_url_key" ON "products"("fonte_url");
ALTER TABLE "products" ADD COLUMN "ean_collegato_da" UUID;
