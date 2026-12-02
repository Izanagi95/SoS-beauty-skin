import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

// Un'unica istanza in sviluppo, per non esaurire le connessioni con l'hot reload.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const raw = process.env.DATABASE_URL ?? "";
  const url = new URL(raw);
  // Il driver pg ignora ?schema=: lo applichiamo sia alle query generate (schema)
  // sia a quelle raw e alle funzioni pg_trgm (search_path su ogni connessione).
  const schema = url.searchParams.get("schema") ?? "public";
  url.searchParams.delete("schema");
  url.searchParams.delete("pgbouncer");
  const adapter = new PrismaPg(
    {
      connectionString: url.toString(),
      options: `-c search_path="${schema.replace(/"/g, "")}",public,extensions`,
    },
    { schema },
  );
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
