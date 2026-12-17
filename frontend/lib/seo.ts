// SEO de Capital Fourge: títulos, descripciones, canónicas y alternativas de idioma por página.
//
// Idiomas: el español vive en la URL limpia (/about) y el inglés en la misma URL con ?lang=en.
// Cada página declara ambas versiones con hreflang, y x-default apunta al español (mercado principal).

import type { Metadata } from "next";

import type { Locale } from "@/lib/i18n/locale";
import { resolveLocale } from "@/lib/i18n/server";

export const SITE_URL = "https://www.capitalfourge.com";
export const SITE_NAME = "Capital Fourge";

type Copy = { title: string; description: string };

interface PageSeo {
  path: string;
  /** false = noindex (sigue enlazando, pero no aparece en Google) */
  index: boolean;
  /** título completo, sin la plantilla "| Capital Fourge" */
  absolute?: boolean;
  es: Copy;
  en: Copy;
}

export const PAGES = {
  home: {
    path: "/",
    index: true,
    absolute: true,
    es: {
      title: "Simulador de bolsa gratis con dinero ficticio | Capital Fourge",
      description:
        "Simulador de bolsa gratis: opera acciones de Colombia y EE. UU., ETF, cripto, divisas y materias primas con precios reales y dinero ficticio. Sin tarjeta.",
    },
    en: {
      title: "Capital Fourge · Investment simulator with play money",
      description:
        "Learn to invest without risking your money: build portfolios and trade stocks, ETFs, crypto, forex and commodities with real prices and play money.",
    },
  },
  about: {
    path: "/about",
    index: true,
    es: {
      title: "Quiénes somos: simulador de inversión hecho en Barranquilla",
      description:
        "Quiénes somos y por qué creamos Capital Fourge: una plataforma de Barranquilla, Colombia, para aprender a invertir y probar tus estrategias sin riesgo.",
    },
    en: {
      title: "About us",
      description:
        "Who we are and why we built Capital Fourge: a platform from Barranquilla, Colombia, to learn investing and test your strategies risk-free.",
    },
  },
  simuladorColombia: {
    path: "/simulador-bolsa-colombia",
    index: true,
    absolute: true,
    es: {
      title: "Simulador de bolsa en Colombia gratis con acciones de la BVC",
      description:
        "Simulador de bolsa gratis en Colombia: practica con Ecopetrol, Grupo Cibest, ISA y otras acciones de la BVC con dinero ficticio y precios de mercado.",
    },
    en: {
      title: "Free Colombia stock market simulator with BVC stocks",
      description:
        "Free stock market simulator for Colombia: practice with Ecopetrol, Grupo Cibest, ISA and other BVC stocks using play money and market prices. No card.",
    },
  },
  publicPortfolios: {
    path: "/public-portfolios",
    index: true,
    es: {
      title: "Ranking de portafolios de inversión con mejor rendimiento",
      description:
        "Mira los portafolios públicos con mejor rendimiento en Capital Fourge: qué acciones, cripto y ETF usan otros inversores, y compárate con ellos.",
    },
    en: {
      title: "Portfolio leaderboard",
      description:
        "The best-performing public portfolios on Capital Fourge. See which assets other investors use and compare your results.",
    },
  },
  register: {
    path: "/register",
    index: true,
    es: {
      title: "Crea tu cuenta gratis en el simulador de bolsa",
      description:
        "Regístrate gratis en Capital Fourge y empieza con dinero ficticio a practicar inversión con precios reales de mercado.",
    },
    en: {
      title: "Create your free account",
      description: "Sign up free for Capital Fourge and start practicing investing with play money and real market prices.",
    },
  },
  login: {
    path: "/login",
    index: false,
    es: { title: "Iniciar sesión", description: "Entra a tu cuenta de Capital Fourge para seguir con tus portafolios." },
    en: { title: "Log in", description: "Log in to your Capital Fourge account to keep working on your portfolios." },
  },
  terms: {
    path: "/terms",
    index: true,
    es: {
      title: "Términos y condiciones",
      description:
        "Términos y condiciones de uso de Capital Fourge, el simulador de inversión con dinero ficticio: tu cuenta, el uso del servicio y sus límites.",
    },
    en: { title: "Terms and conditions", description: "Terms and conditions of use for Capital Fourge." },
  },
  privacy: {
    path: "/privacy",
    index: true,
    es: {
      title: "Política de privacidad",
      description: "Cómo trata Capital Fourge tus datos personales, conforme a la Ley 1581 de 2012 de Colombia.",
    },
    en: {
      title: "Privacy policy",
      description: "How Capital Fourge handles your personal data, under Colombia's Law 1581 of 2012.",
    },
  },
} satisfies Record<string, PageSeo>;

export type PageKey = keyof typeof PAGES;

/** URL de una página en un idioma: español limpio, inglés con ?lang=en. */
/** Imagen de app/opengraph-image.tsx. Se declara explícita: un openGraph propio de página reemplaza al heredado. */
export const OG_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "Capital Fourge · Simulador de inversión con dinero ficticio y precios reales",
};

export function localizedPath(path: string, locale: Locale) {
  return locale === "en" ? `${path}?lang=en` : path;
}

export function languageAlternates(path: string) {
  return {
    "es": localizedPath(path, "es"),
    "en": localizedPath(path, "en"),
    "x-default": localizedPath(path, "es"),
  };
}

export function buildPageMetadata(page: PageSeo, locale: Locale): Metadata {
  const copy = page[locale];
  const url = localizedPath(page.path, locale);
  const fullTitle = page.absolute ? copy.title : `${copy.title} | ${SITE_NAME}`;
  return {
    title: page.absolute ? { absolute: copy.title } : copy.title,
    description: copy.description,
    alternates: { canonical: url, languages: languageAlternates(page.path) },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      url,
      title: fullTitle,
      description: copy.description,
      locale: locale === "es" ? "es_CO" : "en_US",
      alternateLocale: locale === "es" ? ["en_US"] : ["es_CO"],
      images: [OG_IMAGE],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description: copy.description, images: [OG_IMAGE.url] },
    robots: page.index ? { index: true, follow: true } : { index: false, follow: true },
  };
}

/** Para los layout.tsx de cada ruta: `export const generateMetadata = () => pageMetadata("about")`. */
export async function pageMetadata(key: PageKey): Promise<Metadata> {
  return buildPageMetadata(PAGES[key], await resolveLocale());
}

/** Área privada (requiere cuenta). Va aparte de PAGES: sin canónica, sin hreflang y fuera del sitemap. */
export const PRIVATE_PAGES = {
  dashboard: {
    es: { title: "Resumen de tu cuenta", description: "Saldo, rendimiento y últimos movimientos de todos tus portafolios." },
    en: { title: "Account overview", description: "Balance, performance and latest activity across all your portfolios." },
  },
  portfolios: {
    es: { title: "Tus portafolios", description: "Crea, revisa y compara tus portafolios de inversión con dinero ficticio." },
    en: { title: "Your portfolios", description: "Create, review and compare your play-money investment portfolios." },
  },
  portfolioDetail: {
    es: { title: "Detalle del portafolio", description: "Posiciones, rendimiento y operaciones de uno de tus portafolios." },
    en: { title: "Portfolio details", description: "Holdings, performance and trades of one of your portfolios." },
  },
  explorer: {
    es: { title: "Explorar mercados", description: "Busca acciones, ETF, cripto, divisas y materias primas para operar en tus portafolios." },
    en: { title: "Explore markets", description: "Find stocks, ETFs, crypto, forex and commodities to trade in your portfolios." },
  },
  transactions: {
    es: { title: "Tus movimientos", description: "Historial de compras, ventas y depósitos de tus portafolios." },
    en: { title: "Your activity", description: "History of purchases, sales and deposits in your portfolios." },
  },
  leaderboard: {
    es: { title: "Ranking de la comunidad", description: "Compara tu rendimiento con el de otros usuarios de Capital Fourge." },
    en: { title: "Community leaderboard", description: "Compare your performance with other Capital Fourge users." },
  },
  settings: {
    es: { title: "Configuración de la cuenta", description: "Cambia tus datos, tus preferencias y la seguridad de tu cuenta." },
    en: { title: "Account settings", description: "Change your details, preferences and account security." },
  },
  admin: {
    es: { title: "Administración", description: "Herramientas internas para el equipo de Capital Fourge." },
    en: { title: "Administration", description: "Internal tools for the Capital Fourge team." },
  },
} satisfies Record<string, Record<Locale, Copy>>;

/** Título absoluto: la plantilla del layout raíz no llega a las rutas anidadas (/explorer/[symbol]). */
function privateCopyMetadata({ title, description }: Copy): Metadata {
  return { title: { absolute: `${title} | ${SITE_NAME}` }, description, robots: { index: false, follow: false } };
}

/** Para los layout.tsx del área privada. */
export async function privateMetadata(key: keyof typeof PRIVATE_PAGES): Promise<Metadata> {
  return privateCopyMetadata(PRIVATE_PAGES[key][await resolveLocale()]);
}

/** Página de un activo del explorador: el símbolo distingue un título de otro. */
export async function assetMetadata(symbol: string): Promise<Metadata> {
  const copy =
    (await resolveLocale()) === "es"
      ? { title: `${symbol}: precio y gráfico`, description: `Precio, gráfico e indicadores de ${symbol} para operar con dinero ficticio.` }
      : { title: `${symbol}: price and chart`, description: `Price, chart and indicators for ${symbol} to trade with play money.` };
  return privateCopyMetadata(copy);
}
