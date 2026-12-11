import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/profilo", "/accedi", "/aggiungi", "/cerca"].flatMap((p) => [p, `/en${p}`]).concat([
        "/api/",
        "/vai/",
      ]),
    },
    sitemap: `${env.siteUrl.replace(/\/$/, "")}/sitemap.xml`,
  };
}
