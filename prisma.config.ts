import "dotenv/config";
import { defineConfig } from "prisma/config";

// La CLI (migrate, studio) usa la connessione diretta di Supabase (porta 5432).
// L'app a runtime usa DATABASE_URL (pooler) tramite src/lib/db/prisma.ts.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"],
  },
});
