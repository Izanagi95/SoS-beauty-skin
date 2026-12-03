-- Impronte visive (DINOv2) delle foto prodotto, per il riconoscimento dall'aspetto della confezione
CREATE TABLE "product_image_embeddings" (
    "product_id" UUID NOT NULL,
    "modello" TEXT NOT NULL,
    "vettore" BYTEA NOT NULL,
    "immagine_url" TEXT NOT NULL,
    "creato_il" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "product_image_embeddings_pkey" PRIMARY KEY ("product_id")
);
ALTER TABLE "product_image_embeddings" ADD CONSTRAINT "product_image_embeddings_product_id_fkey"
    FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
