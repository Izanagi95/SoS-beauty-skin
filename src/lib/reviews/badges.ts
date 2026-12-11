import type { Lang } from "@/lib/i18n/locales";

export interface UserStats {
  recensioniApprovate: number;
  recensioniVerificate: number;
  prodottiAggiunti: number;
}

export const POINTS = {
  recensioneApprovata: 10,
  scontrinoVerificato: 20,
  prodottoApprovato: 5,
} as const;

export const BADGES = [
  {
    id: "prima-recensione",
    nome: "Prima recensione",
    en: "First review",
    test: (s: UserStats) => s.recensioniApprovate >= 1,
  },
  {
    id: "recensore",
    nome: "Recensore",
    en: "Reviewer",
    test: (s: UserStats) => s.recensioniApprovate >= 5,
  },
  {
    id: "esperto",
    nome: "Esperto",
    en: "Expert",
    test: (s: UserStats) => s.recensioniApprovate >= 20,
  },
  {
    id: "acquisto-verificato",
    nome: "Acquisto verificato",
    en: "Verified purchase",
    test: (s: UserStats) => s.recensioniVerificate >= 1,
  },
  {
    id: "fidato",
    nome: "Recensore fidato",
    en: "Trusted reviewer",
    test: (s: UserStats) => s.recensioniVerificate >= 10,
  },
  {
    id: "esploratore",
    nome: "Esploratore",
    en: "Explorer",
    test: (s: UserStats) => s.prodottiAggiunti >= 3,
  },
] as const;

export function computePoints(s: UserStats): number {
  return (
    s.recensioniApprovate * POINTS.recensioneApprovata +
    s.recensioniVerificate * POINTS.scontrinoVerificato +
    s.prodottiAggiunti * POINTS.prodottoApprovato
  );
}

export function computeBadges(s: UserStats): string[] {
  return BADGES.filter((b) => b.test(s)).map((b) => b.id);
}

export function badgeName(id: string, lang: Lang = "it"): string {
  const b = BADGES.find((x) => x.id === id);
  return (lang === "en" ? b?.en : b?.nome) ?? id;
}
