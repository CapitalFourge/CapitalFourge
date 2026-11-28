"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { setFormatLocale } from "@/lib/format";
import { getDictionary, type Dictionary } from "@/lib/i18n/messages";
import { DOCUMENT_TITLE, detectBrowserLocale, readLocaleCookie, writeLocaleCookie, type Locale } from "@/lib/i18n/locale";

interface I18nContextValue {
  locale: Locale;
  t: Dictionary;
  /** Cambia el idioma y lo recuerda (cookie para que el servidor lo respete en la próxima carga). */
  setLocale: (locale: Locale) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ initialLocale, children }: { initialLocale: Locale; children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  // Los formateadores de números/fechas siguen al idioma activo antes de pintar a los hijos.
  setFormatLocale(locale);

  const setLocale = useCallback((next: Locale) => {
    writeLocaleCookie(next);
    try {
      localStorage.setItem("cf_lang", next);
    } catch {
      /* sin almacenamiento: basta con la cookie */
    }
    document.documentElement.lang = next;
    // Solo el título general; las páginas con título propio lo recuperan al navegar.
    if (Object.values(DOCUMENT_TITLE).includes(document.title)) document.title = DOCUMENT_TITLE[next];
    setLocaleState(next);
  }, []);

  // Sin elección guardada, el servidor solo conoce Accept-Language. En el cliente afinamos con la
  // zona horaria (país hispanohablante → español) y guardamos el resultado para las próximas cargas.
  useEffect(() => {
    if (readLocaleCookie()) return;
    const detected = detectBrowserLocale();
    writeLocaleCookie(detected);
    if (detected !== initialLocale) queueMicrotask(() => setLocaleState(detected));
  }, [initialLocale]);

  const value = useMemo(() => ({ locale, t: getDictionary(locale), setLocale }), [locale, setLocale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

const FALLBACK: I18nContextValue = { locale: "es", t: getDictionary("es"), setLocale: () => {} };

/** Fuera del provider (p. ej. en tests) se usa español. */
export function useI18n() {
  return useContext(I18nContext) ?? FALLBACK;
}

/** Atajo: el diccionario del idioma activo. */
export function useT() {
  return useI18n().t;
}
