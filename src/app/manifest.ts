import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SoS Beauty Skin",
    short_name: "SoS Beauty",
    description: "Recensioni skincare verificate: scansiona e scopri pro, contro e difetti reali.",
    start_url: "/",
    display: "standalone",
    background_color: "#fbf8f6",
    theme_color: "#b4475f",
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
