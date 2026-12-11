/**
 * Ingredienti spiegati: riconosce nella lista INCI gli attivi più noti e quelli a cui fare attenzione,
 * e li spiega in una riga. Non è un giudizio medico: solo cosa fa di solito l'ingrediente.
 */
export type IngredientKind = "attivo" | "attenzione";

export interface IngredientInfo {
  nome: string;
  spiegazione: string;
  tipo: IngredientKind;
}

const DICT: (IngredientInfo & { re: RegExp })[] = [
  { re: /\bniacinamide\b/i, nome: "Niacinamide", tipo: "attivo", spiegazione: "Vitamina B3: uniforma il colorito, riduce pori e sebo, rinforza la barriera." },
  { re: /\b(sodium )?hyaluron(ic acid|ate)\b|\bhydrolyzed hyaluronic\b/i, nome: "Acido ialuronico", tipo: "attivo", spiegazione: "Trattiene l'acqua nella pelle: idrata e rimpolpa." },
  { re: /\bceramide/i, nome: "Ceramidi", tipo: "attivo", spiegazione: "Lipidi naturali della pelle: riparano la barriera e riducono la secchezza." },
  { re: /\bcentella asiatica\b|\bmadecassoside\b|\basiaticoside\b/i, nome: "Centella asiatica", tipo: "attivo", spiegazione: "Lenitiva: calma arrossamenti e irritazioni, aiuta la pelle a ripararsi." },
  { re: /\bpanthenol\b/i, nome: "Pantenolo", tipo: "attivo", spiegazione: "Provitamina B5: lenisce e idrata." },
  { re: /\ballantoin\b/i, nome: "Allantoina", tipo: "attivo", spiegazione: "Lenitiva e ammorbidente." },
  { re: /\bsalicylic acid\b|\bbetaine salicylate\b/i, nome: "Acido salicilico (BHA)", tipo: "attivo", spiegazione: "Esfolia dentro i pori: utile contro punti neri e brufoli. Può seccare." },
  { re: /\bglycolic acid\b/i, nome: "Acido glicolico (AHA)", tipo: "attivo", spiegazione: "Esfoliante: leviga e illumina. Aumenta la sensibilità al sole: usa la protezione solare." },
  { re: /\blactic acid\b/i, nome: "Acido lattico (AHA)", tipo: "attivo", spiegazione: "Esfoliante delicato e idratante. Usa la protezione solare." },
  { re: /\bmandelic acid\b/i, nome: "Acido mandelico (AHA)", tipo: "attivo", spiegazione: "Esfoliante delicato, adatto anche a pelli sensibili." },
  { re: /\bgluconolactone\b|\blactobionic acid\b/i, nome: "PHA", tipo: "attivo", spiegazione: "Esfoliante molto delicato, poco irritante." },
  { re: /\bazelaic acid\b/i, nome: "Acido azelaico", tipo: "attivo", spiegazione: "Contro brufoli, rossori e macchie." },
  { re: /\bretinol\b|\bretinal\b|\bretinyl\b|\bhydroxypinacolone retinoate\b/i, nome: "Retinolo / retinoidi", tipo: "attivo", spiegazione: "Anti-età: stimola il rinnovo della pelle, attenua rughe e macchie. Usalo la sera, con la protezione solare di giorno; sconsigliato in gravidanza." },
  { re: /\bbakuchiol\b/i, nome: "Bakuchiol", tipo: "attivo", spiegazione: "Alternativa vegetale e più delicata al retinolo." },
  { re: /\bascorbic acid\b|\bascorbyl\b|\bascorbyl glucoside\b|\bethyl ascorbic\b/i, nome: "Vitamina C", tipo: "attivo", spiegazione: "Antiossidante: illumina e attenua le macchie." },
  { re: /\btocopher(ol|yl)\b/i, nome: "Vitamina E", tipo: "attivo", spiegazione: "Antiossidante e nutriente." },
  { re: /\btranexamic acid\b/i, nome: "Acido tranexamico", tipo: "attivo", spiegazione: "Attenua macchie scure e segni lasciati dai brufoli." },
  { re: /\balpha[- ]arbutin\b|\barbutin\b/i, nome: "Arbutina", tipo: "attivo", spiegazione: "Schiarisce le macchie scure." },
  { re: /\bpeptide|\bpalmitoyl\b|\bacetyl hexapeptide\b|\bcopper tripeptide\b/i, nome: "Peptidi", tipo: "attivo", spiegazione: "Anti-età: aiutano a mantenere la pelle compatta." },
  { re: /\badenosine\b/i, nome: "Adenosina", tipo: "attivo", spiegazione: "Anti-rughe e lenitiva." },
  { re: /\bsnail secretion filtrate\b|\bsnail mucin\b/i, nome: "Bava di lumaca", tipo: "attivo", spiegazione: "Idrata e aiuta a riparare la pelle e i segni." },
  { re: /\bpropolis\b/i, nome: "Propoli", tipo: "attivo", spiegazione: "Nutriente e lenitiva, con azione purificante." },
  { re: /\bmelaleuca alternifolia\b|\btea tree\b/i, nome: "Tea tree", tipo: "attivo", spiegazione: "Purificante contro le imperfezioni. Può irritare le pelli sensibili." },
  { re: /\bzinc (oxide|pca)\b/i, nome: "Zinco", tipo: "attivo", spiegazione: "Regola il sebo e lenisce; l'ossido di zinco è anche un filtro solare." },
  { re: /\bsqualane\b/i, nome: "Squalano", tipo: "attivo", spiegazione: "Olio leggero: nutre senza ungere." },
  { re: /\bglycerin\b/i, nome: "Glicerina", tipo: "attivo", spiegazione: "Idratante semplice ed efficace." },
  { re: /\burea\b/i, nome: "Urea", tipo: "attivo", spiegazione: "Idrata in profondità e ammorbidisce le zone secche." },
  { re: /\bcamellia sinensis\b|\bgreen tea\b/i, nome: "Tè verde", tipo: "attivo", spiegazione: "Antiossidante e lenitivo." },
  { re: /\bheartleaf\b|\bhouttuynia cordata\b/i, nome: "Houttuynia (heartleaf)", tipo: "attivo", spiegazione: "Lenitiva e purificante, per pelli irritate o con brufoli." },
  { re: /\bmugwort\b|\bartemisia\b/i, nome: "Artemisia", tipo: "attivo", spiegazione: "Lenitiva per pelli sensibili e arrossate." },
  { re: /\brice (extract|ferment|water)\b|\boryza sativa\b/i, nome: "Riso", tipo: "attivo", spiegazione: "Illumina e ammorbidisce." },
  { re: /\bgalactomyces\b/i, nome: "Galactomyces", tipo: "attivo", spiegazione: "Fermento che illumina e uniforma il colorito." },
  { re: /\bbeta[- ]glucan\b/i, nome: "Beta-glucano", tipo: "attivo", spiegazione: "Idrata e calma la pelle." },
  { re: /\b(parfum|fragrance|perfume)\b/i, nome: "Profumo", tipo: "attenzione", spiegazione: "Profumazione: può irritare le pelli sensibili o reattive." },
  { re: /\b(linalool|limonene|citronellol|geraniol|eugenol|citral|coumarin)\b/i, nome: "Allergeni del profumo", tipo: "attenzione", spiegazione: "Componenti del profumo che possono dare allergie in alcune persone." },
  { re: /\balcohol denat\b|\bsd alcohol\b|\bethanol\b/i, nome: "Alcol denaturato", tipo: "attenzione", spiegazione: "Rende la texture leggera ma può seccare e irritare se è tra i primi ingredienti." },
  { re: /\b\w*paraben\b/i, nome: "Parabeni", tipo: "attenzione", spiegazione: "Conservanti sicuri alle dosi consentite; qualcuno preferisce evitarli." },
  { re: /\bessential oil\b|\b(lavandula|citrus \w+) .*oil\b/i, nome: "Oli essenziali", tipo: "attenzione", spiegazione: "Profumano ma possono irritare le pelli sensibili." },
];

/** Gli ingredienti riconosciuti, prima gli attivi e poi quelli a cui fare attenzione. */
export function explainIngredients(inci: string | null | undefined): IngredientInfo[] {
  if (!inci) return [];
  const found = DICT.filter((d) => d.re.test(inci)).map(({ nome, spiegazione, tipo }) => ({ nome, spiegazione, tipo }));
  return [...found.filter((f) => f.tipo === "attivo"), ...found.filter((f) => f.tipo === "attenzione")];
}
