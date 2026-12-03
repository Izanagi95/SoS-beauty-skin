import { slugify } from "./slug";

/**
 * Nomi originali (coreano, giapponese) delle marche, aggiunti al testo di ricerca dei prodotti:
 * così si trovano anche scrivendo la marca come sulla confezione, o con il testo letto dallo scanner.
 * Solo nomi verificati; chiave = nome della marca come lo mostriamo.
 */
const NATIVE: Record<string, string> = {
  COSRX: "코스알엑스",
  "Beauty of Joseon": "조선미녀",
  Anua: "아누아",
  SKIN1004: "스킨1004",
  Torriden: "토리든",
  iUNIK: "아이유닉",
  Mixsoon: "믹순",
  "Haruharu Wonder": "하루하루원더",
  "AXIS-Y": "엑시스와이",
  Medicube: "메디큐브",
  TIRTIR: "티르티르",
  "Round Lab": "라운드랩",
  Manyo: "마녀공장",
  "d'Alba": "달바",
  "Dear, Klairs": "클레어스",
  Missha: "미샤",
  Neogen: "네오젠",
  heimish: "헤이미쉬",
  "Medi-Peel": "메디필",
  celimax: "셀리맥스",
  "Thank You Farmer": "땡큐파머",
  Jumiso: "주미소",
  Tocobo: "토코보",
  Mediheal: "메디힐",
  numbuzin: "넘버즈인",
  "Holika Holika": "홀리카홀리카",
  Tonymoly: "토니모리",
  "Nature Republic": "네이처리퍼블릭",
  "Pyunkang Yul": "편강율",
  "It's Skin": "잇츠스킨",
  Abib: "아비브",
  Rovectin: "로벡틴",
  Beplain: "비플레인",
  "Cell Fusion C": "셀퓨전씨",
  CNP: "차앤박",
  "Papa Recipe": "파파레시피",
  Tiam: "티암",
  "By Wishtrend": "바이위시트렌드",
  "Sungboon Editor": "성분에디터",
  Banobagi: "바노바기",
  "Dr. Different": "닥터디퍼런트",
  Aprilskin: "에이프릴스킨",
  Arencia: "아렌시아",
  "Cos De BAHA": "코스드바하",
  Dermafirm: "더마펌",
  Innisfree: "이니스프리",
  Laneige: "라네즈",
  "Dr. Jart+": "닥터자르트",
  Aestura: "에스트라",
  "Some By Mi": "썸바이미",
  Ongredients: "온그리디언츠",
  Muldream: "물드림",
  Esfolio: "에스폴리오",
  // Giappone
  FANCL: "ファンケル",
  "Hada Labo Tokyo": "肌ラボ",
  Decorté: "コスメデコルテ",
  Sekkisei: "雪肌精",
  "Koh Gen Do": "江原道",
  Lululun: "ルルルン",
  Shiseido: "資生堂",
  Bioré: "ビオレ",
  Curél: "キュレル",
};

const BY_SLUG = new Map(Object.entries(NATIVE).map(([k, v]) => [slugify(k), v]));

/** Nome originale della marca, se lo conosciamo (cerca per slug: "BIORE", "Bioré" e "biore" vanno bene). */
export function nativeBrandName(brand: string | null | undefined): string | null {
  return brand ? (BY_SLUG.get(slugify(brand)) ?? null) : null;
}

/** Slug delle marche con nome originale noto (per ricalcolare il testo di ricerca). */
export const NATIVE_BRAND_SLUGS = [...BY_SLUG.keys()];
