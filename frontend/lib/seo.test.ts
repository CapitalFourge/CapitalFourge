import { describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ headers: vi.fn(), cookies: vi.fn() }));

import { detectServerLocale, isSpanishCountry, visitorCountry } from "@/lib/i18n/locale";
import { PAGES, PRIVATE_PAGES, buildPageMetadata, languageAlternates, localizedPath } from "@/lib/seo";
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

  it("las páginas privadas no repiten título ni descripción entre sí ni con las públicas", () => {
    const copies = [...Object.values(PAGES), ...Object.values(PRIVATE_PAGES)].flatMap((p) => [p.es, p.en]);
    expect(new Set(copies.map((c) => c.title)).size).toBe(copies.length);
    expect(new Set(copies.map((c) => c.description)).size).toBe(copies.length);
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

  it("/login no se indexa ni sale en el sitemap; /register sí", () => {
    const urls = sitemap().map((e) => e.url);
    expect(urls.some((u) => u.includes("/login"))).toBe(false);
    expect(urls).toContain("https://www.capitalfourge.com/register");
    expect(buildPageMetadata(PAGES.login, "es").robots).toEqual({ index: false, follow: true });
  });

  it("el lastmod del sitemap es fijo, no la hora de cada petición", () => {
    const a = sitemap();
    const b = sitemap();
    expect(a[0].lastModified).toEqual(b[0].lastModified);
    expect(new Date(a[0].lastModified!).toISOString()).toBe("2026-12-02T00:00:00.000Z");
  });

  it("los títulos en español usan las palabras que se buscan", () => {
    expect(PAGES.home.es.title).toBe("Simulador de bolsa gratis con dinero ficticio | Capital Fourge");
    expect(PAGES.about.es.title).toBe("Quiénes somos: simulador de inversión hecho en Barranquilla");
    expect(PAGES.publicPortfolios.es.title).toBe("Ranking de portafolios de inversión con mejor rendimiento");
    expect(PAGES.register.es.title).toBe("Crea tu cuenta gratis en el simulador de bolsa");
    expect(PAGES.home.es.description).toMatch(/^Simulador de bolsa gratis: /);
    expect(PAGES.terms.es.description).toMatch(/simulador de inversión con dinero ficticio/);
    expect(buildPageMetadata(PAGES.about, "es").openGraph).toMatchObject({
      title: "Quiénes somos: simulador de inversión hecho en Barranquilla | Capital Fourge",
    });
  });

  it("/simulador-bolsa-colombia se indexa con su título, descripción y hreflang", () => {
    const page = PAGES.simuladorColombia;
    expect(page.path).toBe("/simulador-bolsa-colombia");
    expect(page.index).toBe(true);
    expect(page.es.title).toBe("Simulador de bolsa en Colombia gratis con acciones de la BVC");
    for (const locale of ["es", "en"] as const) {
      const meta = buildPageMetadata(page, locale);
      const title = (meta.title as { absolute: string }).absolute;
      expect(title.length).toBeLessThanOrEqual(60);
      expect(page[locale].description.length).toBeGreaterThanOrEqual(140);
      expect(page[locale].description.length).toBeLessThanOrEqual(160);
    }
    expect(page.es.description).toMatch(/simulador de bolsa/i);
    expect(page.es.description).toMatch(/Colombia/);
    expect(page.es.description).toMatch(/gratis/);

    const entries = sitemap().filter((e) => e.url.includes("/simulador-bolsa-colombia"));
    expect(entries.map((e) => e.url)).toEqual([
      "https://www.capitalfourge.com/simulador-bolsa-colombia",
      "https://www.capitalfourge.com/simulador-bolsa-colombia?lang=en",
    ]);
    expect(entries[0].alternates?.languages).toEqual({
      es: "https://www.capitalfourge.com/simulador-bolsa-colombia",
      en: "https://www.capitalfourge.com/simulador-bolsa-colombia?lang=en",
    });
  });

  it("los textos en inglés no cambian", () => {
    expect(PAGES.home.en.title).toBe("Capital Fourge · Investment simulator with play money");
    expect(PAGES.about.en.title).toBe("About us");
    expect(PAGES.publicPortfolios.en.title).toBe("Portfolio leaderboard");
    expect(PAGES.register.en.title).toBe("Create your free account");
    expect(PAGES.terms.en.description).toBe("Terms and conditions of use for Capital Fourge.");
  });
});
