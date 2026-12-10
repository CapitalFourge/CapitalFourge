import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ headers: vi.fn(), cookies: vi.fn() }));
vi.mock("@/components/landing/public-nav", () => ({ PublicNav: () => null }));

import Page from "@/app/simulador-bolsa-colombia/page";
import { I18nProvider } from "@/lib/i18n/provider";
import { getDictionary } from "@/lib/i18n/messages";
import { simuladorStructuredData } from "@/lib/structured-data";

const S = getDictionary("es").simulador;

function renderPage(locale: "es" | "en" = "es") {
  return render(
    <I18nProvider initialLocale={locale}>
      <Page />
    </I18nProvider>,
  );
}

describe("página Simulador de bolsa en Colombia", () => {
  it("tiene un solo h1 con «simulador de bolsa» y «Colombia»", () => {
    renderPage();
    const h1s = screen.getAllByRole("heading", { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0].textContent).toMatch(/simulador de bolsa/i);
    expect(h1s[0].textContent).toMatch(/Colombia/);
  });

  it("muestra las secciones y la lista de acciones de la BVC", () => {
    renderPage();
    const h2s = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(h2s).toEqual(expect.arrayContaining([S.whatTitle, S.stocksTitle, S.stepsTitle, S.compareTitle, S.faqTitle, S.ctaTitle]));
    for (const stock of ["Ecopetrol", "Grupo Cibest (antes Bancolombia)", "ISA", "Banco de Bogotá", "Celsia", "ETB", "Cementos Argos"]) {
      expect(screen.getByText(stock)).toBeInTheDocument();
    }
  });

  it("muestra la tabla comparativa con «No consta» donde falta el dato", () => {
    renderPage();
    const table = screen.getByRole("table");
    expect(within(table).getAllByRole("row")).toHaveLength(1 + S.compareRows.length);
    expect(within(table).getByRole("rowheader", { name: "Capital Fourge" })).toBeInTheDocument();
    expect(within(table).getAllByText("No consta").length).toBeGreaterThan(0);
    expect(table.textContent).not.toMatch(/el mejor/i);
  });

  it("muestra de 4 a 6 preguntas frecuentes, el botón de registro y el aviso legal", () => {
    renderPage();
    expect(S.faq.length).toBeGreaterThanOrEqual(4);
    expect(S.faq.length).toBeLessThanOrEqual(6);
    for (const { q, a } of S.faq) {
      expect(screen.getByText(q)).toBeInTheDocument();
      expect(screen.getByText(a)).toBeInTheDocument();
    }
    expect(screen.getAllByRole("link", { name: /Crear cuenta gratis/ })[0]).toHaveAttribute("href", "/register");
    expect(screen.getByText(/no es asesoría de inversión/i)).toHaveTextContent(/Superintendencia Financiera de Colombia/);
  });

  it("el JSON-LD FAQPage repite exactamente las preguntas visibles", () => {
    const { container } = renderPage();
    const visible = Array.from(container.querySelectorAll("dt")).map((dt) => ({
      q: dt.textContent,
      a: dt.nextElementSibling?.textContent,
    }));
    const faq = simuladorStructuredData("es")["@graph"][0] as {
      "@type": string;
      mainEntity: { name: string; acceptedAnswer: { text: string } }[];
    };
    expect(faq["@type"]).toBe("FAQPage");
    expect(faq.mainEntity.map((e) => ({ q: e.name, a: e.acceptedAnswer.text }))).toEqual(visible);
  });

  it("el JSON-LD lleva las migas Inicio → Simulador de bolsa en Colombia", () => {
    const crumbs = simuladorStructuredData("es")["@graph"][1] as { itemListElement: { name: string; item: string }[] };
    expect(crumbs.itemListElement.map((c) => [c.name, c.item])).toEqual([
      ["Inicio", "https://www.capitalfourge.com/"],
      ["Simulador de bolsa en Colombia", "https://www.capitalfourge.com/simulador-bolsa-colombia"],
    ]);
    expect(simuladorStructuredData("en")["@graph"][1]).toMatchObject({
      itemListElement: [{ item: "https://www.capitalfourge.com/?lang=en" }, { item: "https://www.capitalfourge.com/simulador-bolsa-colombia?lang=en" }],
    });
  });

  it("tiene entre 700 y 1.100 palabras en español", () => {
    const { container } = renderPage();
    const words = (container.textContent ?? "").split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(700);
    expect(words).toBeLessThanOrEqual(1100);
  });

  it("no enlaza a la demo ni promete un saldo inicial: la billetera empieza vacía", () => {
    const { container } = renderPage();
    expect(screen.queryByRole("link", { name: /demo/i })).toBeNull();
    expect(container.querySelector("a[href=\"/login\"]")).toBeNull();
    expect(container.textContent).toMatch(/billetera empieza vacía/);
    const capitalFourge = within(screen.getByRole("table")).getByRole("rowheader", { name: "Capital Fourge" }).closest("tr");
    expect(capitalFourge).toHaveTextContent("Recargas lo que quieras");
    expect(capitalFourge?.textContent).not.toMatch(/100\.000/);
    const faqLd = JSON.stringify(simuladorStructuredData("es"));
    expect(faqLd).not.toMatch(/100\.000/);
  });

  it("la versión en inglés está traducida", () => {
    renderPage("en");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/stock market simulator/i);
  });
});
