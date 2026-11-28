"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, useState } from "react";

import { setFormatLocale } from "@/lib/format";
import { getDictionary, type Dictionary } from "@/lib/i18n/messages";
import { writeLocaleCookie, type Locale } from "@/lib/i18n/locale";

interface I18nContextValue {
  locale: Locale;
  t: Dictionary;
  /** Cambia el idioma y lo recuerda (cookie para que el servidor lo respete en la próxima carga). */
  setLocale: (locale: Locale) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ initialLocale, children }: { initialLocale: Locale; children: React.ReactNode }) {
  // El idioma lo decide el servidor (proxy.ts: ?lang, cookie, navegador y país). El cliente ya no
  // lo cambia por su cuenta: así los buscadores indexan exactamente el HTML que reciben.
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const router = useRouter();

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
    setLocaleState(next);
    // Vuelve a pedir al servidor los metadatos (título, descripción) en el nuevo idioma.
    router.refresh?.();
  }, [router]);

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
