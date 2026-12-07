-- Tipo di pelle nel profilo e prodotti salvati (preferiti)
ALTER TABLE "profiles" ADD COLUMN "tipo_pelle" TEXT;

CREATE TABLE "favorites" (
    "user_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "creato_il" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "favorites_pkey" PRIMARY KEY ("user_id","product_id")
);
CREATE INDEX "favorites_product_id_idx" ON "favorites"("product_id");
ALTER TABLE "favorites" ADD CONSTRAINT "favorites_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "profiles"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "favorites" ADD CONSTRAINT "favorites_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- Descrizione del produttore
ALTER TABLE "products" ADD COLUMN "descrizione" TEXT;
