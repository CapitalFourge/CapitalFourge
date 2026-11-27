// Formateadores compartidos para cifras financieras.

const usd2 = new Intl.NumberFormat("es-CO", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const usd0 = new Intl.NumberFormat("es-CO", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
// Notación financiera estándar (K, M, B, T): en español "mil M" se lee mal.
const compactFmt = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

export function formatUSD(value: number | null | undefined, opts: { decimals?: 0 | 2 } = {}) {
  const v = Number.isFinite(value) ? (value as number) : 0;
  return opts.decimals === 0 ? usd0.format(v) : usd2.format(v);
}

/** Precio de un activo: más decimales para activos de precio bajo (forex, altcoins). */
export function formatPrice(value: number | null | undefined) {
  const v = Number.isFinite(value) ? (value as number) : 0;
  const digits = Math.abs(v) >= 1000 ? 2 : Math.abs(v) >= 1 ? 2 : 4;
  return new Intl.NumberFormat("es-CO", { style: "currency", currency: "USD", minimumFractionDigits: digits, maximumFractionDigits: Math.max(digits, Math.abs(v) < 10 ? 4 : 2) }).format(v);
}

export function formatSignedUSD(value: number) {
  return `${value >= 0 ? "+" : "−"}${usd2.format(Math.abs(value))}`;
}

export function formatPct(value: number | null | undefined, signed = true) {
  const v = Number.isFinite(value) ? (value as number) : 0;
  const sign = signed ? (v > 0 ? "+" : v < 0 ? "−" : "") : "";
  return `${sign}${Math.abs(v).toFixed(2)}%`;
}

export function formatCompact(value: number | null | undefined) {
  return compactFmt.format(Number.isFinite(value) ? (value as number) : 0);
}

export function formatQty(value: number) {
  if (Math.abs(value) >= 100) return value.toLocaleString("es-CO", { maximumFractionDigits: 2 });
  return value.toLocaleString("es-CO", { maximumFractionDigits: 6 });
}

export function trendClass(value: number | null | undefined) {
  const v = value ?? 0;
  return v > 0 ? "text-gain" : v < 0 ? "text-loss" : "text-slate-400";
}

export type AssetClass = "Acciones" | "Cripto" | "Divisas" | "Materias primas";

/** Clase de activo inferida del símbolo (convención Yahoo Finance que usa el data-collector). */
export function assetClassOf(symbol: string): AssetClass {
  const s = symbol.toUpperCase();
  if (s.endsWith("-USD")) return "Cripto";
  if (s.endsWith("=X")) return "Divisas";
  if (s.endsWith("=F")) return "Materias primas";
  return "Acciones";
}

/**
 * Colores fijos por clase de activo, en este orden (validado con el validador
 * de la skill dataviz sobre la superficie #0a0f17: CVD y visión normal ΔE ≥ 26
 * entre vecinos). El color sigue a la clase, nunca al ranking.
 */
export const ASSET_CLASS_ORDER: (AssetClass | "Efectivo")[] = ["Acciones", "Cripto", "Divisas", "Materias primas", "Efectivo"];
export const ASSET_CLASS_COLORS: Record<AssetClass | "Efectivo", string> = {
  Acciones: "#3987e5",
  Cripto: "#d95926",
  Divisas: "#9085e9",
  "Materias primas": "#c98500",
  Efectivo: "#4b5a6e",
};

export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return "Buenos días";
  if (h < 19) return "Buenas tardes";
  return "Buenas noches";
}
