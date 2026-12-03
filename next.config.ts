import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.openbeautyfacts.org" },
      { protocol: "https", hostname: "static.openbeautyfacts.org" },
      // Foto dai negozi Shopify ufficiali delle marche (import siti brand)
      { protocol: "https", hostname: "cdn.shopify.com" },
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  // onnxruntime-node e sharp hanno binari nativi: non vanno impacchettati
  serverExternalPackages: ["pg", "@huggingface/transformers", "onnxruntime-node", "sharp"],
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Fotocamera solo per la scansione dal nostro sito
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
    ];
  },
  experimental: {
    // Due foto prodotto o uno scontrino (max 5 MB ciascuno, vedi src/lib/storage)
    serverActions: { bodySizeLimit: "12mb" },
  },
};

export default nextConfig;
