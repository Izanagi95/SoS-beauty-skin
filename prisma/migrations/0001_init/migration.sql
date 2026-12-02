-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "ProductSource" AS ENUM ('obf', 'utente');

-- CreateEnum
CREATE TYPE "ModerationStatus" AS ENUM ('in_attesa', 'approvata', 'rifiutata');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('utente', 'admin');

-- CreateTable
CREATE TABLE "brands" (
    "id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "sito_ufficiale" TEXT,

    CONSTRAINT "brands_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "products" (
    "id" UUID NOT NULL,
    "ean" TEXT,
    "nome" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "brand_id" UUID,
    "categoria" TEXT,
    "ingredienti" TEXT,
    "immagine_url" TEXT,
    "fonte" "ProductSource" NOT NULL DEFAULT 'obf',
    "stato" "ModerationStatus" NOT NULL DEFAULT 'approvata',
    "creato_il" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "offers" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "negozio" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "prezzo" DECIMAL(10,2),
    "aggiornato_il" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "offers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profiles" (
    "user_id" UUID NOT NULL,
    "punti" INTEGER NOT NULL DEFAULT 0,
    "badge" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "ruolo" "UserRole" NOT NULL DEFAULT 'utente',

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "reviews" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "voto" SMALLINT NOT NULL,
    "testo" TEXT NOT NULL,
    "mesi_utilizzo" INTEGER,
    "verificata" BOOLEAN NOT NULL DEFAULT false,
    "stato" "ModerationStatus" NOT NULL DEFAULT 'in_attesa',
    "spam_score" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "creato_il" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "receipts" (
    "id" UUID NOT NULL,
    "review_id" UUID NOT NULL,
    "file_path" TEXT NOT NULL,
    "esito" "ModerationStatus" NOT NULL DEFAULT 'in_attesa',
    "note" TEXT,

    CONSTRAINT "receipts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "summaries" (
    "product_id" UUID NOT NULL,
    "pro" JSONB NOT NULL,
    "contro" JSONB NOT NULL,
    "difetti" JSONB NOT NULL,
    "avviso_contraffazione" BOOLEAN NOT NULL DEFAULT false,
    "n_recensioni" INTEGER NOT NULL,
    "generato_il" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "summaries_pkey" PRIMARY KEY ("product_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "brands_slug_key" ON "brands"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "products_ean_key" ON "products"("ean");

-- CreateIndex
CREATE UNIQUE INDEX "products_slug_key" ON "products"("slug");

-- CreateIndex
CREATE INDEX "products_brand_id_idx" ON "products"("brand_id");

-- CreateIndex
CREATE INDEX "offers_product_id_idx" ON "offers"("product_id");

-- CreateIndex
CREATE INDEX "reviews_product_id_stato_idx" ON "reviews"("product_id", "stato");

-- CreateIndex
CREATE UNIQUE INDEX "reviews_product_id_user_id_key" ON "reviews"("product_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "receipts_review_id_key" ON "receipts"("review_id");

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offers" ADD CONSTRAINT "offers_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "profiles"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receipts" ADD CONSTRAINT "receipts_review_id_fkey" FOREIGN KEY ("review_id") REFERENCES "reviews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "summaries" ADD CONSTRAINT "summaries_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

