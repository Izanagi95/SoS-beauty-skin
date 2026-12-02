-- AlterTable
ALTER TABLE "products" ADD COLUMN     "creato_da" UUID,
ADD COLUMN     "immagine_retro_url" TEXT,
ADD COLUMN     "search_text" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "senza_profumo" BOOLEAN,
ADD COLUMN     "tags" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "profiles" ADD COLUMN     "email" TEXT,
ADD COLUMN     "nome" TEXT;

-- AlterTable
ALTER TABLE "reviews" ADD COLUMN     "contro" TEXT,
ADD COLUMN     "pro" TEXT;

-- CreateTable
CREATE TABLE "clicks" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "negozio" TEXT NOT NULL,
    "creato_il" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clicks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "clicks_product_id_idx" ON "clicks"("product_id");

-- AddForeignKey
ALTER TABLE "clicks" ADD CONSTRAINT "clicks_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Indice per la ricerca tollerante agli errori di battitura
CREATE INDEX IF NOT EXISTS products_search_text_trgm_idx ON "products" USING gin ("search_text" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS products_tags_idx ON "products" USING gin ("tags");
DROP INDEX IF EXISTS products_nome_trgm_idx;
