import { describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ headers: vi.fn(), cookies: vi.fn() }));

import { detectServerLocale, isSpanishCountry, visitorCountry } from "@/lib/i18n/locale";
import { PAGES, buildPageMetadata, languageAlternates, localizedPath } from "@/lib/seo";
import sitemap from "@/app/sitemap";

describe("idioma decidido en el servidor", () => {
  it("rastreadores sin Accept-Language reciben español (idioma principal)", () => {
    expect(detectServerLocale(null, "US")).toBe("es");
  });

  it("un navegador en español recibe español desde cualquier país", () => {
    expect(detectServerLocale("es-ES,es;q=0.9", "DE")).toBe("es");
  });

  it("un navegador en inglés desde un país hispanohablante recibe español", () => {
    expect(detectServerLocale("en-US,en;q=0.9", "CO")).toBe("es");
    expect(detectServerLocale("en-GB", "mx")).toBe("es");
  });

  it("un navegador en inglés desde otro país recibe inglés", () => {
    expect(detectServerLocale("en-US,en;q=0.9", "US")).toBe("en");
    expect(detectServerLocale("pt-BR", null)).toBe("en");
  });

  it("toma el país de Cloudflare antes que el de Vercel (Vercel solo ve el nodo de Cloudflare)", () => {
    const h = (o: Record<string, string>) => ({ get: (n: string) => o[n] ?? null });
    expect(visitorCountry(h({ "cf-ipcountry": "CO", "x-vercel-ip-country": "US" }))).toBe("CO");
    expect(visitorCountry(h({ "cf-ipcountry": "XX", "x-vercel-ip-country": "MX" }))).toBe("MX");
    expect(visitorCountry(h({ "x-vercel-ip-country": "ES" }))).toBe("ES");
    expect(visitorCountry(h({}))).toBeNull();
  });

  it("reconoce países hispanohablantes", () => {
    expect(isSpanishCountry("CO")).toBe(true);
    expect(isSpanishCountry("BR")).toBe(false);
    expect(isSpanishCountry(undefined)).toBe(false);
  });
});

describe("metadatos", () => {
  it("el inglés vive en la misma URL con ?lang=en", () => {
    expect(localizedPath("/about", "es")).toBe("/about");
    expect(localizedPath("/about", "en")).toBe("/about?lang=en");
    expect(languageAlternates("/")).toEqual({ es: "/", en: "/?lang=en", "x-default": "/" });
  });

  it("cada página tiene título y descripción propios en ambos idiomas", () => {
    const titles = new Set<string>();
    for (const page of Object.values(PAGES)) {
      for (const locale of ["es", "en"] as const) {
        const copy = page[locale];
        expect(copy.title.length).toBeGreaterThan(3);
        expect(copy.description.length).toBeGreaterThan(30);
        expect(copy.description.length).toBeLessThanOrEqual(160);
        titles.add(copy.title);
      }
    }
    expect(titles.size).toBe(Object.keys(PAGES).length * 2);
  });

  it("canónica y hreflang apuntan a la versión de cada idioma", () => {
    const en = buildPageMetadata(PAGES.about, "en");
    expect(en.alternates?.canonical).toBe("/about?lang=en");
    expect(en.alternates?.languages).toMatchObject({ es: "/about", en: "/about?lang=en" });
    expect(en.title).toBe("About us");
    expect(en.openGraph).toMatchObject({ locale: "en_US", title: "About us | Capital Fourge" });
  });

  it("la portada usa título absoluto, sin la plantilla", () => {
    expect(buildPageMetadata(PAGES.home, "es").title).toEqual({ absolute: PAGES.home.es.title });
  });

  it("el sitemap lista cada página indexable en los dos idiomas", () => {
    const entries = sitemap();
    const indexable = Object.values(PAGES).filter((p) => p.index).length;
    expect(entries).toHaveLength(indexable * 2);
    expect(entries.map((e) => e.url)).toContain("https://www.capitalfourge.com/about?lang=en");
    expect(entries.every((e) => !e.url.includes("/dashboard"))).toBe(true);
  });
});
