/**
 * Pulizia scontrini (minimizzazione dei dati):
 * - cancella i file degli scontrini già verificati o rifiutati
 * - cancella i file orfani (nessuna recensione collegata)
 * - cancella gli scontrini mai verificati più vecchi di 90 giorni
 *
 *   npm run cleanup:receipts            # esegue
 *   npm run cleanup:receipts -- --dry   # mostra soltanto
 */
import "dotenv/config";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { prisma } from "../src/lib/db/prisma";
import { features } from "../src/lib/env";
import { supabaseAdmin } from "../src/lib/auth/supabase";
import { deleteFile, storageBucket } from "../src/lib/storage";

const DRY = process.argv.includes("--dry");
const MAX_PENDING_DAYS = 90;

async function listStoredKeys(): Promise<string[]> {
  if (features.supabase) {
    const sb = supabaseAdmin().storage.from(storageBucket("scontrini"));
    const { data: folders } = await sb.list("", { limit: 10000 });
    const keys: string[] = [];
    for (const f of folders ?? []) {
      const { data: files } = await sb.list(f.name, { limit: 10000 });
      for (const file of files ?? []) keys.push(`${f.name}/${file.name}`);
    }
    return keys;
  }
  const root = path.resolve("uploads", "scontrini");
  const keys: string[] = [];
  for (const dir of await readdir(root).catch(() => [] as string[])) {
    for (const file of await readdir(path.join(root, dir)).catch(() => [] as string[])) keys.push(`${dir}/${file}`);
  }
  return keys;
}

async function remove(key: string, why: string) {
  console.log(`${DRY ? "[dry] " : ""}${why}: ${key}`);
  if (!DRY) await deleteFile("scontrini", key);
}

async function main() {
  let n = 0;
  const decided = await prisma.receipt.findMany({ where: { esito: { not: "in_attesa" }, filePath: { not: null } } });
  for (const r of decided) {
    await remove(r.filePath!, "già moderato");
    if (!DRY) await prisma.receipt.update({ where: { id: r.id }, data: { filePath: null } });
    n++;
  }

  const cutoff = new Date(Date.now() - MAX_PENDING_DAYS * 24 * 3600 * 1000);
  const stale = await prisma.receipt.findMany({
    where: { esito: "in_attesa", filePath: { not: null }, review: { creatoIl: { lt: cutoff } } },
  });
  for (const r of stale) {
    await remove(r.filePath!, `in attesa da oltre ${MAX_PENDING_DAYS} giorni`);
    if (!DRY) await prisma.receipt.delete({ where: { id: r.id } });
    n++;
  }

  const referenced = new Set(
    (await prisma.receipt.findMany({ where: { filePath: { not: null } }, select: { filePath: true } })).map((r) => r.filePath),
  );
  for (const key of await listStoredKeys()) {
    if (!referenced.has(key)) {
      await remove(key, "orfano");
      n++;
    }
  }
  console.log(`${n} file ${DRY ? "da cancellare" : "cancellati"}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
