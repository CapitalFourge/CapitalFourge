// Solo para el servidor (usa next/headers).
import { cookies, headers } from "next/headers";

import { LOCALE_COOKIE, LOCALE_HEADER, detectServerLocale, normalizeLocale, visitorCountry, type Locale } from "@/lib/i18n/locale";

/** Idioma de la petición actual: el que decidió proxy.ts; si no pasó por él, cookie y cabeceras. */
export async function resolveLocale(): Promise<Locale> {
  const [h, c] = await Promise.all([headers(), cookies()]);
  return (
    normalizeLocale(h.get(LOCALE_HEADER)) ??
    normalizeLocale(c.get(LOCALE_COOKIE)?.value) ??
    detectServerLocale(h.get("accept-language"), visitorCountry(h))
  );
}
