import type { Metadata } from "next";

import { resolveLocale } from "@/lib/i18n/server";
import { OG_IMAGE, SITE_NAME } from "@/lib/seo";

// Los portafolios compartidos son contenido de cada usuario: se ven bien al compartirlos
// (Open Graph), pero no se indexan para no llenar Google de páginas casi iguales.
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const [{ slug }, locale] = await Promise.all([params, resolveLocale()]);
  const es = locale === "es";
  const title = es ? "Portafolio compartido" : "Shared portfolio";
  const description = es
    ? "Mira la estrategia, los activos y el rendimiento de este portafolio en Capital Fourge."
    : "See the strategy, assets and performance of this portfolio on Capital Fourge.";
  return {
    title,
    description,
    alternates: { canonical: `/share/${encodeURIComponent(slug)}` },
    openGraph: { type: "website", siteName: SITE_NAME, title: `${title} | ${SITE_NAME}`, description, images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title: `${title} | ${SITE_NAME}`, description, images: [OG_IMAGE.url] },
    robots: { index: false, follow: true },
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
