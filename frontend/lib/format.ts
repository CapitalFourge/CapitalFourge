// Formateadores compartidos para cifras financieras. Siguen el idioma activo
// (lo fija I18nProvider con setFormatLocale): es-CO en español, en-US en inglés.

import { intlLocale, type Locale } from "@/lib/i18n/locale";

let current: Locale = "es";
const cache = new Map<string, Intl.NumberFormat>();

export function setFormatLocale(locale: Locale) {
  current = locale;
}

export function getFormatLocale(): Locale {
  return current;
}

function nf(key: string, opts: Intl.NumberFormatOptions, locale = intlLocale(current)) {
  const k = `${locale}|${key}`;
  let f = cache.get(k);
  if (!f) {
    f = new Intl.NumberFormat(locale, opts);
    cache.set(k, f);
  }
  return f;
}

const usd2 = () => nf("usd2", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const usd0 = () => nf("usd0", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
// Notación financiera estándar (K, M, B, T) en ambos idiomas: en español "mil M" se lee mal.
const compactFmt = () => nf("compact", { notation: "compact", maximumFractionDigits: 1 }, "en-US");

export function formatUSD(value: number | null | undefined, opts: { decimals?: 0 | 2 } = {}) {
  const v = Number.isFinite(value) ? (value as number) : 0;
  return opts.decimals === 0 ? usd0().format(v) : usd2().format(v);
}

/** Precio de un activo: más decimales para activos de precio bajo (forex, altcoins). */
export function formatPrice(value: number | null | undefined) {
  const v = Number.isFinite(value) ? (value as number) : 0;
  const digits = Math.abs(v) >= 1000 ? 2 : Math.abs(v) >= 1 ? 2 : 4;
  const max = Math.max(digits, Math.abs(v) < 10 ? 4 : 2);
  return nf(`price${digits}-${max}`, { style: "currency", currency: "USD", minimumFractionDigits: digits, maximumFractionDigits: max }).format(v);
}

export function formatSignedUSD(value: number) {
  return `${value >= 0 ? "+" : "−"}${usd2().format(Math.abs(value))}`;
}

export function formatPct(value: number | null | undefined, signed = true) {
  const v = Number.isFinite(value) ? (value as number) : 0;
  const sign = signed ? (v > 0 ? "+" : v < 0 ? "−" : "") : "";
  return `${sign}${Math.abs(v).toFixed(2)}%`;
}

export function formatCompact(value: number | null | undefined) {
  return compactFmt().format(Number.isFinite(value) ? (value as number) : 0);
}

export function formatQty(value: number) {
  return value.toLocaleString(intlLocale(current), { maximumFractionDigits: Math.abs(value) >= 100 ? 2 : 6 });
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

/** Franja del día para el saludo (el texto sale del diccionario: t.common.greeting[part]). */
export function dayPart(date = new Date()): "morning" | "afternoon" | "evening" {
  const h = date.getHours();
  if (h < 12) return "morning";
  if (h < 19) return "afternoon";
  return "evening";
}

/** Fecha corta en el idioma activo. */
export function formatDate(value: string | number | Date, opts: Intl.DateTimeFormatOptions) {
  return new Date(value).toLocaleDateString(intlLocale(current), opts);
}

export function formatDateTime(value: string | number | Date, opts: Intl.DateTimeFormatOptions) {
  return new Date(value).toLocaleString(intlLocale(current), opts);
}

/** "hace 3 días" / "3 days ago" en el idioma activo. */
export function formatRelative(iso: string) {
  const rel = new Intl.RelativeTimeFormat(current, { numeric: "auto" });
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
  const abs = Math.abs(diff);
  if (abs < 3600) return rel.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rel.format(Math.round(diff / 3600), "hour");
  if (abs < 86400 * 30) return rel.format(Math.round(diff / 86400), "day");
  return formatDate(iso, { day: "2-digit", month: "short" });
}
