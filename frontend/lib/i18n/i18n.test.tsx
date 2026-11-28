import { describe, it, expect, afterEach } from "vitest";
import { act, render, screen, fireEvent } from "@testing-library/react";

import { formatUSD, setFormatLocale } from "@/lib/format";
import { getDictionary } from "@/lib/i18n/messages";
import { I18nProvider, useI18n } from "@/lib/i18n/provider";
import { isSpanishTimezone, localeFromAcceptLanguage, normalizeLocale } from "@/lib/i18n/locale";

/** Estructura de claves de un diccionario (las funciones cuentan como hoja). */
function shape(value: unknown, path = ""): string[] {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return [path];
  return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) => shape(v, path ? `${path}.${k}` : k));
}

describe("detección de idioma", () => {
  it("usa español si el navegador lo pide en cualquier variante", () => {
    expect(localeFromAcceptLanguage("es-CO,es;q=0.9,en;q=0.8")).toBe("es");
    expect(localeFromAcceptLanguage("en-US,en;q=0.9,es;q=0.5")).toBe("es");
  });

  it("usa inglés si el navegador no incluye español", () => {
    expect(localeFromAcceptLanguage("en-US,en;q=0.9")).toBe("en");
    expect(localeFromAcceptLanguage("pt-BR,fr;q=0.8")).toBe("en");
  });

  it("reconoce zonas horarias de países hispanohablantes", () => {
    expect(isSpanishTimezone("America/Bogota")).toBe(true);
    expect(isSpanishTimezone("Europe/Madrid")).toBe(true);
    expect(isSpanishTimezone("America/Argentina/Cordoba")).toBe(true);
    expect(isSpanishTimezone("America/New_York")).toBe(false);
    expect(isSpanishTimezone("Asia/Tokyo")).toBe(false);
  });

  it("normaliza valores de cookie", () => {
    expect(normalizeLocale("en")).toBe("en");
    expect(normalizeLocale("ES")).toBe("es");
    expect(normalizeLocale("fr")).toBeNull();
    expect(normalizeLocale(undefined)).toBeNull();
  });
});

describe("diccionarios", () => {
  it("inglés y español tienen exactamente las mismas claves", () => {
    expect(shape(getDictionary("en")).sort()).toEqual(shape(getDictionary("es")).sort());
  });

  it("ningún texto en inglés está vacío", () => {
    const empty = shape(getDictionary("en")).filter((p) => {
      const v = p.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], getDictionary("en"));
      return typeof v === "string" && v.trim() === "";
    });
    expect(empty).toEqual([]);
  });
});

describe("formatos", () => {
  afterEach(() => setFormatLocale("es"));

  it("usa separadores de cada idioma", () => {
    setFormatLocale("en");
    expect(formatUSD(1234.5)).toContain("1,234.50");
    setFormatLocale("es");
    expect(formatUSD(1234.5)).toContain("1.234,50");
  });
});

function Switcher() {
  const { t, locale, setLocale } = useI18n();
  return (
    <div>
      <p data-testid="label">{t.nav.dashboard}</p>
      <p data-testid="locale">{locale}</p>
      <button onClick={() => setLocale(locale === "es" ? "en" : "es")}>switch</button>
    </div>
  );
}

describe("I18nProvider", () => {
  it("pinta el idioma inicial", () => {
    render(
      <I18nProvider initialLocale="en">
        <Switcher />
      </I18nProvider>
    );
    expect(screen.getByTestId("label")).toHaveTextContent("Overview");
  });

  it("cambia de idioma al instante y lo recuerda en la cookie", () => {
    render(
      <I18nProvider initialLocale="es">
        <Switcher />
      </I18nProvider>
    );
    expect(screen.getByTestId("label")).toHaveTextContent("Resumen");
    act(() => {
      fireEvent.click(screen.getByText("switch"));
    });
    expect(screen.getByTestId("label")).toHaveTextContent("Overview");
    expect(screen.getByTestId("locale")).toHaveTextContent("en");
    expect(document.cookie).toContain("cf_lang=en");
  });

  it("fuera del provider usa español", () => {
    render(<Switcher />);
    expect(screen.getByTestId("label")).toHaveTextContent("Resumen");
  });
});
