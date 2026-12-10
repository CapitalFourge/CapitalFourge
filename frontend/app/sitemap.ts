import type { MetadataRoute } from "next";

import { PAGES, SITE_URL, localizedPath, type PageKey } from "@/lib/seo";

const PRIORITY: Partial<Record<PageKey, number>> = { home: 1, register: 0.9, simuladorColombia: 0.8, about: 0.7, publicPortfolios: 0.7 };
const CHANGE: Partial<Record<PageKey, MetadataRoute.Sitemap[number]["changeFrequency"]>> = {
  home: "weekly",
  publicPortfolios: "daily",
};

// Una entrada por idioma de cada página indexable, con sus alternativas hreflang.
export default function sitemap(): MetadataRoute.Sitemap {
  // Fecha fija: se actualiza a mano cuando cambie el contenido público.
  const lastModified = new Date("2026-12-02");
  return (Object.keys(PAGES) as PageKey[])
    .filter((key) => PAGES[key].index)
    .flatMap((key) => {
      const { path } = PAGES[key];
      const languages = {
        es: `${SITE_URL}${localizedPath(path, "es")}`,
        en: `${SITE_URL}${localizedPath(path, "en")}`,
      };
      return (["es", "en"] as const).map((locale) => ({
        url: languages[locale],
        lastModified,
        changeFrequency: CHANGE[key] ?? "monthly",
        priority: (PRIORITY[key] ?? 0.4) * (locale === "es" ? 1 : 0.9),
        alternates: { languages },
      }));
    });
}
