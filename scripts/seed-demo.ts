/**
 * Dati DEMO per lo sviluppo locale: utenti finti e recensioni di esempio su alcuni prodotti.
 * Non usarlo in produzione (si rifiuta se NODE_ENV=production).
 *
 *   npm run seed:demo
 *   npm run seed:demo -- --clean   # rimuove solo i dati demo
 */
import "dotenv/config";
import { prisma } from "../src/lib/db/prisma";
import { buildSearchText } from "../src/lib/catalog/attributes";

if (process.env.NODE_ENV === "production") throw new Error("seed-demo non va usato in produzione");

const DEMO_DOMAIN = "@demo.local";
const users = ["giulia", "marco", "sara", "luca", "elena", "paolo", "chiara"].map((n, i) => ({
  userId: `00000000-0000-4000-8000-00000000000${i + 1}`,
  nome: n[0].toUpperCase() + n.slice(1),
  email: `${n}${DEMO_DOMAIN}`,
}));

const REVIEWS: { voto: number; testo: string; mesi: number; pro?: string; contro?: string }[] = [
  { voto: 5, mesi: 6, testo: "La uso da sei mesi ogni sera: idrata a lungo senza ungere e la pelle sulle guance non tira più al mattino. Nessuna irritazione.", pro: "Idrata a lungo", contro: "Tubetto piccolo" },
  { voto: 4, mesi: 3, testo: "Buona texture, si assorbe in fretta e va bene sotto il trucco. Dopo tre mesi però il tappo a scatto si è rotto e devo chiuderlo con lo scotch.", contro: "Tappo fragile" },
  { voto: 4, mesi: 2, testo: "Ho la pelle mista e non mi lucida la zona T. Il prezzo è onesto rispetto alla durata, un tubetto dura circa due mesi con uso quotidiano.", pro: "Non lucida" },
  { voto: 2, mesi: 4, testo: "All'inizio andava bene, ma dopo circa quattro mesi di utilizzo mi sono comparsi dei puntini rossi sul mento. Ho smesso e sono spariti.", contro: "Irritazione dopo mesi" },
  { voto: 5, mesi: 1, testo: "Comprata in farmacia su consiglio della dermatologa. Profumo neutro, quasi assente, e la pelle è più morbida già dopo una settimana.", pro: "Senza profumo evidente" },
  { voto: 3, mesi: 5, testo: "Idrata bene ma il tubetto si rompe facilmente vicino al tappo, dopo cinque mesi ho dovuto travasarla. Per il resto nessun problema sulla pelle.", contro: "Confezione fragile" },
  { voto: 4, mesi: 2, testo: "Si assorbe rapidamente e non lascia film appiccicoso. La uso anche sul collo. Unico difetto: il tubetto non permette di usare tutto il prodotto." },
];

async function clean() {
  const ids = users.map((u) => u.userId);
  await prisma.review.deleteMany({ where: { userId: { in: ids } } });
  await prisma.profile.deleteMany({ where: { userId: { in: ids } } });
  await prisma.offer.deleteMany({ where: { negozio: "Demo Shop" } });
}

async function main() {
  await clean();
  if (process.argv.includes("--clean")) {
    console.log("Dati demo rimossi.");
    return;
  }

  // Se il catalogo è vuoto, crea un prodotto di prova
  let products = await prisma.product.findMany({ where: { stato: "approvata" }, take: 4, orderBy: { nome: "asc" } });
  if (!products.length) {
    const brand = await prisma.brand.upsert({ where: { slug: "demo" }, update: {}, create: { nome: "Demo", slug: "demo" } });
    products = [
      await prisma.product.create({
        data: {
          nome: "Crema idratante viso",
          slug: "demo-crema-idratante-viso",
          brandId: brand.id,
          categoria: "creme",
          tags: ["pelle-secca"],
          senzaProfumo: true,
          searchText: buildSearchText("Demo", "Crema idratante viso"),
        },
      }),
    ];
  }

  for (const u of users) await prisma.profile.create({ data: u });

  for (const [pi, p] of products.entries()) {
    const n = pi === 0 ? REVIEWS.length : 2 + pi;
    for (let i = 0; i < n; i++) {
      const r = REVIEWS[(i + pi) % REVIEWS.length];
      await prisma.review.create({
        data: {
          productId: p.id,
          userId: users[i % users.length].userId,
          voto: r.voto,
          testo: r.testo,
          pro: r.pro,
          contro: r.contro,
          mesiUtilizzo: r.mesi,
          stato: "approvata",
          verificata: i % 2 === 0,
        },
      });
    }
    await prisma.offer.create({ data: { productId: p.id, negozio: "Demo Shop", url: "https://example.com", prezzo: 12.9 + pi * 4 } });
  }
  console.log(`Demo: ${users.length} utenti, recensioni su ${products.length} prodotti (primo: /prodotto/${products[0].slug}).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
