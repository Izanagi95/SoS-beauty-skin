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

const DICT: (IngredientInfo & { re: RegExp; en: { nome: string; spiegazione: string } })[] = [
  { re: /\bniacinamide\b/i, nome: "Niacinamide", tipo: "attivo", spiegazione: "Vitamina B3: uniforma il colorito, riduce pori e sebo, rinforza la barriera.", en: { nome: "Niacinamide", spiegazione: "Vitamin B3: evens skin tone, minimises pores and oil, strengthens the barrier." } },
  { re: /\b(sodium )?hyaluron(ic acid|ate)\b|\bhydrolyzed hyaluronic\b/i, nome: "Acido ialuronico", tipo: "attivo", spiegazione: "Trattiene l'acqua nella pelle: idrata e rimpolpa.", en: { nome: "Hyaluronic acid", spiegazione: "Holds water in the skin: hydrates and plumps." } },
  { re: /\bceramide/i, nome: "Ceramidi", tipo: "attivo", spiegazione: "Lipidi naturali della pelle: riparano la barriera e riducono la secchezza.", en: { nome: "Ceramides", spiegazione: "The skin's own lipids: repair the barrier and reduce dryness." } },
  { re: /\bcentella asiatica\b|\bmadecassoside\b|\basiaticoside\b/i, nome: "Centella asiatica", tipo: "attivo", spiegazione: "Lenitiva: calma arrossamenti e irritazioni, aiuta la pelle a ripararsi.", en: { nome: "Centella asiatica", spiegazione: "Soothing: calms redness and irritation, helps the skin repair." } },
  { re: /\bpanthenol\b/i, nome: "Pantenolo", tipo: "attivo", spiegazione: "Provitamina B5: lenisce e idrata.", en: { nome: "Panthenol", spiegazione: "Pro-vitamin B5: soothes and hydrates." } },
  { re: /\ballantoin\b/i, nome: "Allantoina", tipo: "attivo", spiegazione: "Lenitiva e ammorbidente.", en: { nome: "Allantoin", spiegazione: "Soothing and softening." } },
  { re: /\bsalicylic acid\b|\bbetaine salicylate\b/i, nome: "Acido salicilico (BHA)", tipo: "attivo", spiegazione: "Esfolia dentro i pori: utile contro punti neri e brufoli. Può seccare.", en: { nome: "Salicylic acid (BHA)", spiegazione: "Exfoliates inside pores: helps with blackheads and breakouts. Can be drying." } },
  { re: /\bglycolic acid\b/i, nome: "Acido glicolico (AHA)", tipo: "attivo", spiegazione: "Esfoliante: leviga e illumina. Aumenta la sensibilità al sole: usa la protezione solare.", en: { nome: "Glycolic acid (AHA)", spiegazione: "Exfoliant: smooths and brightens. Increases sun sensitivity: wear sunscreen." } },
  { re: /\blactic acid\b/i, nome: "Acido lattico (AHA)", tipo: "attivo", spiegazione: "Esfoliante delicato e idratante. Usa la protezione solare.", en: { nome: "Lactic acid (AHA)", spiegazione: "Gentle, hydrating exfoliant. Wear sunscreen." } },
  { re: /\bmandelic acid\b/i, nome: "Acido mandelico (AHA)", tipo: "attivo", spiegazione: "Esfoliante delicato, adatto anche a pelli sensibili.", en: { nome: "Mandelic acid (AHA)", spiegazione: "Gentle exfoliant, suitable for sensitive skin too." } },
  { re: /\bgluconolactone\b|\blactobionic acid\b/i, nome: "PHA", tipo: "attivo", spiegazione: "Esfoliante molto delicato, poco irritante.", en: { nome: "PHA", spiegazione: "Very gentle, low-irritation exfoliant." } },
  { re: /\bazelaic acid\b/i, nome: "Acido azelaico", tipo: "attivo", spiegazione: "Contro brufoli, rossori e macchie.", en: { nome: "Azelaic acid", spiegazione: "Targets breakouts, redness and dark spots." } },
  { re: /\bretinol\b|\bretinal\b|\bretinyl\b|\bhydroxypinacolone retinoate\b/i, nome: "Retinolo / retinoidi", tipo: "attivo", spiegazione: "Anti-età: stimola il rinnovo della pelle, attenua rughe e macchie. Usalo la sera, con la protezione solare di giorno; sconsigliato in gravidanza.", en: { nome: "Retinol / retinoids", spiegazione: "Anti-ageing: boosts skin renewal, softens wrinkles and dark spots. Use at night with sunscreen by day; not recommended during pregnancy." } },
  { re: /\bbakuchiol\b/i, nome: "Bakuchiol", tipo: "attivo", spiegazione: "Alternativa vegetale e più delicata al retinolo.", en: { nome: "Bakuchiol", spiegazione: "Plant-based, gentler alternative to retinol." } },
  { re: /\bascorbic acid\b|\bascorbyl\b|\bascorbyl glucoside\b|\bethyl ascorbic\b/i, nome: "Vitamina C", tipo: "attivo", spiegazione: "Antiossidante: illumina e attenua le macchie.", en: { nome: "Vitamin C", spiegazione: "Antioxidant: brightens and fades dark spots." } },
  { re: /\btocopher(ol|yl)\b/i, nome: "Vitamina E", tipo: "attivo", spiegazione: "Antiossidante e nutriente.", en: { nome: "Vitamin E", spiegazione: "Antioxidant and nourishing." } },
  { re: /\btranexamic acid\b/i, nome: "Acido tranexamico", tipo: "attivo", spiegazione: "Attenua macchie scure e segni lasciati dai brufoli.", en: { nome: "Tranexamic acid", spiegazione: "Fades dark spots and post-acne marks." } },
  { re: /\balpha[- ]arbutin\b|\barbutin\b/i, nome: "Arbutina", tipo: "attivo", spiegazione: "Schiarisce le macchie scure.", en: { nome: "Arbutin", spiegazione: "Lightens dark spots." } },
  { re: /\bpeptide|\bpalmitoyl\b|\bacetyl hexapeptide\b|\bcopper tripeptide\b/i, nome: "Peptidi", tipo: "attivo", spiegazione: "Anti-età: aiutano a mantenere la pelle compatta.", en: { nome: "Peptides", spiegazione: "Anti-ageing: help keep skin firm." } },
  { re: /\badenosine\b/i, nome: "Adenosina", tipo: "attivo", spiegazione: "Anti-rughe e lenitiva.", en: { nome: "Adenosine", spiegazione: "Anti-wrinkle and soothing." } },
  { re: /\bsnail secretion filtrate\b|\bsnail mucin\b/i, nome: "Bava di lumaca", tipo: "attivo", spiegazione: "Idrata e aiuta a riparare la pelle e i segni.", en: { nome: "Snail mucin", spiegazione: "Hydrates and helps repair skin and marks." } },
  { re: /\bpropolis\b/i, nome: "Propoli", tipo: "attivo", spiegazione: "Nutriente e lenitiva, con azione purificante.", en: { nome: "Propolis", spiegazione: "Nourishing and soothing, with a purifying effect." } },
  { re: /\bmelaleuca alternifolia\b|\btea tree\b/i, nome: "Tea tree", tipo: "attivo", spiegazione: "Purificante contro le imperfezioni. Può irritare le pelli sensibili.", en: { nome: "Tea tree", spiegazione: "Purifying, for blemishes. Can irritate sensitive skin." } },
  { re: /\bzinc (oxide|pca)\b/i, nome: "Zinco", tipo: "attivo", spiegazione: "Regola il sebo e lenisce; l'ossido di zinco è anche un filtro solare.", en: { nome: "Zinc", spiegazione: "Regulates oil and soothes; zinc oxide is also a sunscreen filter." } },
  { re: /\bsqualane\b/i, nome: "Squalano", tipo: "attivo", spiegazione: "Olio leggero: nutre senza ungere.", en: { nome: "Squalane", spiegazione: "Lightweight oil: nourishes without greasiness." } },
  { re: /\bglycerin\b/i, nome: "Glicerina", tipo: "attivo", spiegazione: "Idratante semplice ed efficace.", en: { nome: "Glycerin", spiegazione: "Simple, effective humectant." } },
  { re: /\burea\b/i, nome: "Urea", tipo: "attivo", spiegazione: "Idrata in profondità e ammorbidisce le zone secche.", en: { nome: "Urea", spiegazione: "Deeply hydrates and softens dry patches." } },
  { re: /\bcamellia sinensis\b|\bgreen tea\b/i, nome: "Tè verde", tipo: "attivo", spiegazione: "Antiossidante e lenitivo.", en: { nome: "Green tea", spiegazione: "Antioxidant and soothing." } },
  { re: /\bheartleaf\b|\bhouttuynia cordata\b/i, nome: "Houttuynia (heartleaf)", tipo: "attivo", spiegazione: "Lenitiva e purificante, per pelli irritate o con brufoli.", en: { nome: "Houttuynia (heartleaf)", spiegazione: "Soothing and purifying, for irritated or breakout-prone skin." } },
  { re: /\bmugwort\b|\bartemisia\b/i, nome: "Artemisia", tipo: "attivo", spiegazione: "Lenitiva per pelli sensibili e arrossate.", en: { nome: "Mugwort", spiegazione: "Soothing for sensitive, reddened skin." } },
  { re: /\brice (extract|ferment|water)\b|\boryza sativa\b/i, nome: "Riso", tipo: "attivo", spiegazione: "Illumina e ammorbidisce.", en: { nome: "Rice", spiegazione: "Brightens and softens." } },
  { re: /\bgalactomyces\b/i, nome: "Galactomyces", tipo: "attivo", spiegazione: "Fermento che illumina e uniforma il colorito.", en: { nome: "Galactomyces", spiegazione: "Ferment that brightens and evens skin tone." } },
  { re: /\bbeta[- ]glucan\b/i, nome: "Beta-glucano", tipo: "attivo", spiegazione: "Idrata e calma la pelle.", en: { nome: "Beta-glucan", spiegazione: "Hydrates and calms the skin." } },
  { re: /\b(parfum|fragrance|perfume)\b/i, nome: "Profumo", tipo: "attenzione", spiegazione: "Profumazione: può irritare le pelli sensibili o reattive.", en: { nome: "Fragrance", spiegazione: "Scent: may irritate sensitive or reactive skin." } },
  { re: /\b(linalool|limonene|citronellol|geraniol|eugenol|citral|coumarin)\b/i, nome: "Allergeni del profumo", tipo: "attenzione", spiegazione: "Componenti del profumo che possono dare allergie in alcune persone.", en: { nome: "Fragrance allergens", spiegazione: "Fragrance components that can cause allergies in some people." } },
  { re: /\balcohol denat\b|\bsd alcohol\b|\bethanol\b/i, nome: "Alcol denaturato", tipo: "attenzione", spiegazione: "Rende la texture leggera ma può seccare e irritare se è tra i primi ingredienti.", en: { nome: "Denatured alcohol", spiegazione: "Makes textures light but can dry and irritate when it is high on the list." } },
  { re: /\b\w*paraben\b/i, nome: "Parabeni", tipo: "attenzione", spiegazione: "Conservanti sicuri alle dosi consentite; qualcuno preferisce evitarli.", en: { nome: "Parabens", spiegazione: "Preservatives that are safe at permitted levels; some people prefer to avoid them." } },
  { re: /\bessential oil\b|\b(lavandula|citrus \w+) .*oil\b/i, nome: "Oli essenziali", tipo: "attenzione", spiegazione: "Profumano ma possono irritare le pelli sensibili.", en: { nome: "Essential oils", spiegazione: "Add scent but can irritate sensitive skin." } },
];

/** Gli ingredienti riconosciuti, prima gli attivi e poi quelli a cui fare attenzione. */
export function explainIngredients(inci: string | null | undefined, lang: "it" | "en" = "it"): IngredientInfo[] {
  if (!inci) return [];
  const found = DICT.filter((d) => d.re.test(inci)).map(({ nome, spiegazione, tipo, en }) =>
    lang === "en" ? { ...en, tipo } : { nome, spiegazione, tipo },
  );
  return [...found.filter((f) => f.tipo === "attivo"), ...found.filter((f) => f.tipo === "attenzione")];
}
