// Detección de idioma de Capital Fourge (sin permisos ni servicios externos):
//   1. La elección del usuario (cookie `cf_lang`) siempre manda.
//   2. Si no eligió: español si el navegador está en español (Accept-Language / navigator.languages)
//      o si su zona horaria es de un país hispanohablante. Si no, inglés.

export type Locale = "es" | "en";
export const LOCALES: Locale[] = ["es", "en"];
export const LOCALE_COOKIE = "cf_lang";

/** Zonas horarias IANA de países hispanohablantes (aproximación de ubicación sin pedir permisos). */
const SPANISH_TIMEZONES = [
  "America/Bogota", "America/Mexico_City", "America/Monterrey", "America/Merida", "America/Cancun", "America/Chihuahua",
  "America/Hermosillo", "America/Mazatlan", "America/Tijuana", "America/Matamoros", "America/Ojinaga", "America/Bahia_Banderas",
  "America/Argentina/", "America/Buenos_Aires", "America/Santiago", "America/Punta_Arenas", "America/Lima", "America/Caracas",
  "America/Guayaquil", "America/La_Paz", "America/Asuncion", "America/Montevideo", "America/Panama", "America/Costa_Rica",
  "America/Managua", "America/Tegucigalpa", "America/El_Salvador", "America/Guatemala", "America/Havana", "America/Santo_Domingo",
  "America/Puerto_Rico", "Europe/Madrid", "Atlantic/Canary", "Africa/Ceuta", "Africa/Malabo", "Pacific/Galapagos", "Pacific/Easter",
];

export function isSpanishTimezone(tz: string | undefined | null) {
  if (!tz) return false;
  return SPANISH_TIMEZONES.some((z) => (z.endsWith("/") ? tz.startsWith(z) : tz === z));
}

export function normalizeLocale(value: string | undefined | null): Locale | null {
  if (!value) return null;
  const v = value.toLowerCase();
  if (v.startsWith("es")) return "es";
  if (v.startsWith("en")) return "en";
  return null;
}

/** Servidor: a partir del header Accept-Language. */
export function localeFromAcceptLanguage(header: string | null | undefined): Locale {
  if (!header) return "es";
  const langs = header
    .split(",")
    .map((p) => p.split(";")[0].trim().toLowerCase())
    .filter(Boolean);
  return langs.some((l) => l.startsWith("es")) ? "es" : "en";
}

/** Cliente: idiomas del navegador + zona horaria. */
export function detectBrowserLocale(): Locale {
  if (typeof window === "undefined") return "es";
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
  if (langs.some((l) => l?.toLowerCase().startsWith("es"))) return "es";
  let tz: string | undefined;
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    tz = undefined;
  }
  return isSpanishTimezone(tz) ? "es" : "en";
}

export function readLocaleCookie(): Locale | null {
  if (typeof document === "undefined") return null;
  const m = document.cookie.match(new RegExp(`(?:^|; )${LOCALE_COOKIE}=([^;]+)`));
  return normalizeLocale(m?.[1]);
}

export function writeLocaleCookie(locale: Locale) {
  if (typeof document === "undefined") return;
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
}

/** Locale de Intl para números y fechas. */
export function intlLocale(locale: Locale) {
  return locale === "es" ? "es-CO" : "en-US";
}

/** Título del documento por idioma (lo usan el layout del servidor y el cambio de idioma en cliente). */
export const DOCUMENT_TITLE: Record<Locale, string> = {
  es: "Capital Fourge | Aprende a invertir sin arriesgar tu dinero",
  en: "Capital Fourge | Learn to invest without risking your money",
};
