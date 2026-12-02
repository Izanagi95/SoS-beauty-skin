-- Gli scontrini vengono cancellati dopo la verifica: resta solo l esito
ALTER TABLE "receipts" ALTER COLUMN "file_path" DROP NOT NULL;
