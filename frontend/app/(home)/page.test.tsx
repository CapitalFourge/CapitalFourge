import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Solo nos interesa el titular: el resto de la landing se sustituye por nada.
vi.mock("@/components/landing/hero-terminal", () => ({ HeroTerminal: () => null }));
vi.mock("@/components/landing/market-backdrop", () => ({ MarketBackdrop: () => null }));
vi.mock("@/components/landing/what-if", () => ({ WhatIf: () => null }));
vi.mock("@/components/landing/public-nav", () => ({ PublicNav: () => null }));
vi.mock("@/components/landing/how-it-works", () => ({ HowItWorks: () => null }));
vi.mock("@/components/landing/animated-number", () => ({ AnimatedNumber: () => null }));
// happy-dom hace que useReducedMotion devuelva true; aquí simulamos un visitante sin esa preferencia.
vi.mock("framer-motion", async (importOriginal) => ({
  ...(await importOriginal<typeof import("framer-motion")>()),
  useReducedMotion: () => false,
}));
vi.mock("@/components/landing/fx", () => {
  const Pass = ({ children }: { children?: React.ReactNode }) => <>{children}</>;
  return { CurrencyMatrix: () => null, GlowCard: Pass, Magnetic: Pass, ScrollCue: () => null, ScrollProgress: () => null };
});

import Home from "@/app/(home)/page";
import { I18nProvider } from "@/lib/i18n/provider";

describe("palabra que rota en el titular", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("la palabra siguiente entra mientras sale la anterior: el hueco nunca queda vacío", () => {
    render(
      <I18nProvider initialLocale="es">
        <Home />
      </I18nProvider>,
    );
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1).toHaveTextContent("acciones");

    act(() => {
      vi.advanceTimersByTime(2200);
    });

    // Con mode="wait" "cripto" no aparecería hasta que "acciones" terminara de salir (~0,4 s).
    expect(h1).toHaveTextContent("cripto");
  });
});

describe("sección de mercados", () => {
  it("enlaza a la página del simulador de bolsa en Colombia", () => {
    render(
      <I18nProvider initialLocale="es">
        <Home />
      </I18nProvider>,
    );
    expect(screen.getByRole("link", { name: /Ver el simulador de bolsa en Colombia/ })).toHaveAttribute("href", "/simulador-bolsa-colombia");
  });

  it("nombra Grupo Cibest y presenta los US$ 100.000 como ejemplo de recarga, no como regalo", () => {
    const { container } = render(
      <I18nProvider initialLocale="es">
        <Home />
      </I18nProvider>,
    );
    expect(container.textContent).toMatch(/Grupo Cibest \(antes Bancolombia\)/);
    expect(container.textContent).toMatch(/Ejemplo de recarga/);
    expect(container.textContent).not.toMatch(/Reclamar mis/);
  });
});
