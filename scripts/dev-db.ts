/**
 * Postgres locale per sviluppo e test (nessun servizio esterno).
 * Avvio: npm run db:local  → postgresql://postgres:postgres@localhost:54329/postgres
 */
import EmbeddedPostgres from "embedded-postgres";
import path from "node:path";

const pg = new EmbeddedPostgres({
  databaseDir: path.resolve(".local-db"),
  user: "postgres",
  password: "postgres",
  port: 54329,
  persistent: true,
  // Su Windows il default sarebbe WIN1252: i nomi prodotto contengono caratteri di ogni lingua
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
});

async function main() {
  const fs = await import("node:fs");
  if (!fs.existsSync(path.resolve(".local-db", "PG_VERSION"))) await pg.initialise();
  await pg.start();
  console.log("Postgres locale avviato su postgresql://postgres:postgres@localhost:54329/postgres");
  const stop = async () => {
    await pg.stop();
    process.exit(0);
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
