/**
 * Tipo di prodotto in italiano, letto dal nome (spesso in inglese: "Snail Repair Intensive Ampoule").
 * L'ordine conta: le regole più specifiche prima ("eye cream" prima di "cream").
 */
const RULES: [RegExp, string][] = [
  [/\b(sun ?(cream|screen|stick|milk|serum|essence|gel)|spf\s?\d+|sunblock|solare)\b/i, "Protezione solare"],
  [/\b(eye|occhi)\b.*\b(patch|patches|mask)\b|\b(eye|hydrogel) patch/i, "Patch occhi"],
  [/\b(eye|occhi)\b/i, "Contorno occhi"],
  [/\b(lip|labbra)\b/i, "Labbra"],
  [/\b(hand|body|foot|feet|mani|corpo|piedi)\b/i, "Corpo e mani"],
  [/\b(cleansing oil|cleansing balm|olio struccante)\b/i, "Struccante"],
  [/\b(micellar|micellare)\b/i, "Acqua micellare"],
  [/\b(cleanser|cleansing|foam|wash|detergente)\b/i, "Detergente"],
  [/\b(sheet mask|mask sheet|maschera in tessuto)\b/i, "Maschera in tessuto"],
  [/\b(sleeping (mask|pack)|overnight mask)\b/i, "Maschera notte"],
  [/\b(mask|pack|maschera)\b/i, "Maschera"],
  [/\b(peeling|scrub|exfoliat\w*|esfoliant\w*)\b/i, "Esfoliante"],
  [/\b(pads?|dischetti)\b/i, "Dischetti tonici"],
  [/\b(toner|tonico|skin softener)\b/i, "Tonico"],
  [/\b(ampoule|ampoules|fiala)\b/i, "Fiala"],
  [/\b(essence|essenza)\b/i, "Essenza"],
  [/\b(serum|siero)\b/i, "Siero"],
  [/\b(bb|cc) cream\b/i, "BB cream"],
  [/\b(cushion)\b/i, "Cushion"],
  [/\b(mist|spray)\b/i, "Spray viso"],
  [/\b(face oil|facial oil|olio viso)\b/i, "Olio viso"],
  [/\b(emulsion|lotion|fluid|fluido|latte)\b/i, "Emulsione"],
  [/\b(gel)\b/i, "Gel idratante"],
  [/\b(balm|balsamo)\b/i, "Balsamo"],
  [/\b(cream|crema)\b/i, "Crema"],
];

export function productType(nome: string): string | null {
  for (const [re, label] of RULES) if (re.test(nome)) return label;
  return null;
}

const pg = (re: RegExp) => re.source.replaceAll("\\b", "\\y");

/**
 * Regex Postgres per i prodotti dello stesso tipo: il nome corrisponde alla regola
 * e a nessuna delle regole più specifiche prima (una "lip essence" non è un'essenza).
 */
export function productTypePg(nome: string): { si: string; no: string | null } | null {
  const i = RULES.findIndex(([re]) => re.test(nome));
  if (i < 0) return null;
  const prima = RULES.slice(0, i).map(([re]) => `(${pg(re)})`);
  return { si: pg(RULES[i][0]), no: prima.length ? prima.join("|") : null };
}

/** Le etichette di tutti i tipi (per i test delle traduzioni) */
export const RULES_LABELS = RULES.map(([, l]) => l);
