import type { MetadataRoute } from "next";
import { localePath, makeT, type Lang } from "@/lib/i18n/locales";

/** Manifest dell'app installabile nella lingua data (nome, descrizione, scorciatoie). */
export function buildManifest(lang: Lang): MetadataRoute.Manifest {
  const t = makeT(lang);
  return {
    name: "SoS Beauty Skin",
    short_name: "SoS Beauty",
    description: t(
      "Recensioni skincare verificate: scansiona e scopri pro, contro e difetti reali.",
      "Verified skincare reviews: scan and discover real pros, cons and flaws.",
    ),
    start_url: localePath(lang, "/"),
    display: "standalone",
    background_color: "#fbf8f6",
    theme_color: "#b4475f",
    lang,
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-maskable.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
    shortcuts: [
      { name: t("Scansiona", "Scan"), url: localePath(lang, "/scansiona") },
      { name: t("Cerca", "Search"), url: localePath(lang, "/cerca") },
    ],
  };
}

export const manifestResponse = (lang: Lang) =>
  Response.json(buildManifest(lang), { headers: { "content-type": "application/manifest+json" } });
