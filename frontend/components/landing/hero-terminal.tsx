"use client";

// Vista del producto para el hero de la landing: es la interfaz real (mismos tokens,
// mismas tablas) alimentada por el mercado simulado del modo demo. Los precios se
// mueven de verdad y cada pocos segundos se "ejecuta" una orden.

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { LogoMark } from "@/components/brand/logo";
import { getDailyHistory, getLivePrice } from "@/lib/mocks/market";
import { formatPct, formatPrice, formatUSD } from "@/lib/format";
import { useIsClient } from "@/lib/use-client";
import { cn } from "@/lib/utils";

const HOLDINGS = [
  { symbol: "NVDA", name: "NVIDIA", qty: 40 },
  { symbol: "AAPL", name: "Apple", qty: 28 },
  { symbol: "BTC-USD", name: "Bitcoin", qty: 0.08 },
  { symbol: "GC=F", name: "Oro", qty: 2 },
];

const FILLS = [
  { side: "Compra", symbol: "AAPL", qty: 3 },
  { side: "Venta", symbol: "NVDA", qty: 5 },
  { side: "Compra límite", symbol: "BTC-USD", qty: 0.01 },
];

const W = 520;
const H = 150;

function useTick(ms: number) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), ms);
    return () => clearInterval(t);
  }, [ms]);
  return tick;
}

export function HeroTerminal() {
  const ready = useIsClient();
  const reduce = useReducedMotion();
  const tick = useTick(2400);
  const fillTick = useTick(5200);

  // Curva de 120 días del portafolio de ejemplo (suma de las posiciones a precio de cierre).
  const curve = useMemo(() => {
    if (!ready) return null;
    const series = HOLDINGS.map((h) => getDailyHistory(h.symbol, 120).map((c) => c.close * h.qty));
    const values = series[0].map((_, i) => series.reduce((s, arr) => s + (arr[i] ?? 0), 0));
    const min = Math.min(...values);
    const max = Math.max(...values);
    const pts = values.map((v, i) => [(i / (values.length - 1)) * W, H - 8 - ((v - min) / (max - min || 1)) * (H - 24)]);
    const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
    return { line, area: `${line} L${W} ${H} L0 ${H} Z`, first: values[0], last: values[values.length - 1], lastPt: pts[pts.length - 1] };
  }, [ready]);

  // Precios en vivo (se recalculan en cada tick).
  const rows = useMemo(() => {
    if (!ready) return [];
    void tick;
    return HOLDINGS.map((h) => {
      const hist = getDailyHistory(h.symbol, 2);
      const prev = hist[hist.length - 1]?.close ?? 0;
      const price = getLivePrice(h.symbol);
      return { ...h, price, change: prev ? ((price - prev) / prev) * 100 : 0, value: price * h.qty };
    });
  }, [ready, tick]);

  const total = rows.reduce((s, r) => s + r.value, 0);
  const periodPct = curve && curve.first ? ((curve.last - curve.first) / curve.first) * 100 : 0;
  const fill = FILLS[fillTick % FILLS.length];
  const trend = periodPct >= 0 ? "#3ee0a1" : "#fb7185";
  const showFill = ready && fillTick > 0;

  return (
    <div className="relative">
      <div className="overflow-hidden rounded-xl border border-white/10 bg-[var(--ink-1)] shadow-[0_40px_120px_-20px_rgba(0,0,0,0.75)]">
        {/* Barra de la app */}
        <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <LogoMark className="h-5 w-5" />
            <span className="text-xs font-medium text-slate-300">Crecimiento Tecnológico</span>
            <span className="chip hidden sm:inline-flex">Público</span>
          </div>
          <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-amber-300/20 bg-amber-300/[0.07] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-200/90">
            <span className="hidden sm:inline">Datos de la&nbsp;</span>demo
          </span>
        </div>

        {/* Valor + curva */}
        <div className="px-5 pt-4">
          <p className="text-[11px] text-slate-500">Valor del portafolio</p>
          <div className="mt-1 flex items-baseline gap-3">
            <span className="num text-[28px] font-semibold tracking-tight text-white">{ready ? formatUSD(total) : "US$ —"}</span>
            {ready && (
              <span className={cn("num text-sm font-medium", periodPct >= 0 ? "text-gain" : "text-loss")}>
                {formatPct(periodPct)} <span className="font-normal text-slate-500">en 120 días</span>
              </span>
            )}
          </div>
        </div>
        <div className="relative mt-2 h-[150px]">
          {curve && (
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
              <defs>
                <linearGradient id="hero-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={trend} stopOpacity="0.2" />
                  <stop offset="100%" stopColor={trend} stopOpacity="0" />
                </linearGradient>
              </defs>
              {[0.25, 0.5, 0.75].map((f) => (
                <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="rgba(148,163,184,0.08)" vectorEffect="non-scaling-stroke" />
              ))}
              <motion.path
                d={curve.area}
                fill="url(#hero-area)"
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.1, duration: 0.8 }}
              />
              <motion.path
                d={curve.line}
                stroke={trend}
                strokeWidth="2"
                fill="none"
                vectorEffect="non-scaling-stroke"
                initial={reduce ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.6, ease: [0.65, 0, 0.35, 1], delay: 0.25 }}
              />
            </svg>
          )}
        </div>

        {/* Posiciones con precios en vivo */}
        <table className="data-table text-[13px]">
          <thead>
            <tr>
              <th>Activo</th>
              <th className="text-right">Precio</th>
              <th className="text-right">24h</th>
              <th className="hidden text-right sm:table-cell">Valor</th>
            </tr>
          </thead>
          <tbody>
            {(ready ? rows : HOLDINGS.map((h) => ({ ...h, price: 0, change: 0, value: 0 }))).map((r) => (
              <tr key={r.symbol}>
                <td className="py-2.5">
                  <span className="ticker-sym text-white">{r.symbol}</span>
                  <span className="ml-2 text-[11px] text-slate-500">{r.name}</span>
                </td>
                <td className="py-2.5 text-right">
                  <motion.span
                    key={ready ? `${r.symbol}-${tick}` : r.symbol}
                    initial={reduce || !ready ? false : { backgroundColor: r.change >= 0 ? "rgba(52,211,153,0.18)" : "rgba(251,113,133,0.18)" }}
                    animate={{ backgroundColor: "rgba(0,0,0,0)" }}
                    transition={{ duration: 1.2 }}
                    className="num rounded px-1 text-slate-100"
                  >
                    {ready ? formatPrice(r.price) : "—"}
                  </motion.span>
                </td>
                <td className={cn("num py-2.5 text-right font-medium", r.change >= 0 ? "text-gain" : "text-loss")}>{ready ? formatPct(r.change) : ""}</td>
                <td className="num hidden py-2.5 text-right text-slate-300 sm:table-cell">{ready ? formatUSD(r.value, { decimals: 0 }) : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Notificación de orden ejecutada (bucle) */}
      <div className="pointer-events-none absolute -bottom-5 left-4 right-4 flex justify-end sm:-right-6 sm:left-auto" aria-live="polite">
        <AnimatePresence mode="wait">
          {showFill && (
            <motion.div
              key={fillTick}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center gap-3 rounded-lg border border-white/10 bg-[var(--ink-2)] px-3.5 py-2.5 shadow-2xl"
            >
              <CheckCircle2 className="h-4 w-4 text-gain" />
              <div className="text-xs">
                <p className="font-medium text-white">{fill.side} ejecutada</p>
                <p className="num text-slate-400">
                  {fill.qty} {fill.symbol} a {formatPrice(getLivePrice(fill.symbol))}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
