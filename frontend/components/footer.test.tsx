import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// El pie se oculta en el panel; aquí se simula una página pública.
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

import { Footer } from "@/components/footer";

describe("pie de página", () => {
  it("enlaza al simulador de bolsa en Colombia en el grupo del producto", () => {
    render(<Footer />);
    expect(screen.getByRole("link", { name: /Simulador de bolsa en Colombia/ })).toHaveAttribute("href", "/simulador-bolsa-colombia");
  });
});
