// Datos estructurados (schema.org, JSON-LD) para buscadores y respuestas de IA.
// Solo hechos confirmados del proyecto; nada de valoraciones, precios inventados ni reseñas.

import type { Locale } from "@/lib/i18n/locale";
import { PAGES, SITE_NAME, SITE_URL } from "@/lib/seo";

export function structuredData(locale: Locale) {
  const home = PAGES.home[locale];
  const org = `${SITE_URL}/#organization`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": org,
        name: SITE_NAME,
        url: SITE_URL,
        logo: { "@type": "ImageObject", url: `${SITE_URL}/brand/icon-512.png`, width: 512, height: 512 },
        foundingDate: "2026",
        address: { "@type": "PostalAddress", addressLocality: "Barranquilla", addressCountry: "CO" },
        sameAs: ["https://github.com/CapitalFourge"],
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: SITE_NAME,
        url: SITE_URL,
        inLanguage: ["es", "en"],
        publisher: { "@id": org },
      },
      {
        "@type": "WebApplication",
        "@id": `${SITE_URL}/#app`,
        name: SITE_NAME,
        url: SITE_URL,
        description: home.description,
        applicationCategory: "FinanceApplication",
        applicationSubCategory: locale === "es" ? "Simulador de inversión" : "Investment simulator",
        operatingSystem: "Web",
        inLanguage: ["es", "en"],
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        publisher: { "@id": org },
      },
    ],
  };
}
