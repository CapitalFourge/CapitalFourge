// Decide el idioma de cada petición en el servidor, antes de renderizar.
//
// Orden: ?lang=es|en en la URL (enlaces hreflang y cambio de idioma) → cookie cf_lang (elección
// guardada) → Accept-Language + país del visitante (CF-IPCountry de Cloudflare; Vercel como respaldo).
// El resultado viaja al layout en la cabecera x-cf-locale; así el HTML llega ya en su idioma y el
// navegador no lo cambia después (antes Googlebot, con zona horaria de EE. UU., veía la web en inglés).

import { NextResponse, type NextRequest } from "next/server";

import { LOCALE_COOKIE, LOCALE_HEADER, detectServerLocale, normalizeLocale, visitorCountry } from "@/lib/i18n/locale";

const ONE_YEAR = 60 * 60 * 24 * 365;

export function proxy(request: NextRequest) {
  const fromUrl = normalizeLocale(request.nextUrl.searchParams.get("lang"));
  const fromCookie = normalizeLocale(request.cookies.get(LOCALE_COOKIE)?.value);
  const locale =
    fromUrl ??
    fromCookie ??
    detectServerLocale(request.headers.get("accept-language"), visitorCountry(request.headers));

  const headers = new Headers(request.headers);
  headers.set(LOCALE_HEADER, locale);
  const response = NextResponse.next({ request: { headers } });

  // Se recuerda la elección explícita (?lang) y la detección de la primera visita.
  if (fromUrl ? fromUrl !== fromCookie : !fromCookie) {
    response.cookies.set(LOCALE_COOKIE, locale, { path: "/", maxAge: ONE_YEAR, sameSite: "lax" });
  }
  // El mismo URL cambia según idioma: que ninguna caché intermedia mezcle versiones.
  response.headers.set("Vary", "Cookie, Accept-Language");
  return response;
}

export const config = {
  // Solo páginas: fuera estáticos, imágenes, API y archivos con extensión (robots.txt, sitemap.xml…).
  matcher: ["/((?!_next/|api/|brand/|.*\\..*).*)"],
};
