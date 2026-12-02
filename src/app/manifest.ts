import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Recensioni Reali",
    short_name: "Recensioni",
    description: "Recensioni skincare verificate: scansiona e scopri pro, contro e difetti reali.",
    start_url: "/",
    display: "standalone",
    background_color: "#fafaf9",
    theme_color: "#047857",
    lang: "it",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-maskable.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Scansiona", url: "/scansiona" },
      { name: "Cerca", url: "/cerca" },
    ],
  };
}
