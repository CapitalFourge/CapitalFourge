"use client";

// Calculadora "¿Y si hubieras invertido…?": el visitante elige monto, activo y plazo y ve
// cómo habría evolucionado. Usa el histórico simulado del modo demo (se indica en pantalla).

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import { AnimatedNumber } from "@/components/landing/animated-number";
import { getDailyHistory } from "@/lib/mocks/market";
import { formatPct, formatUSD } from "@/lib/format";
import { useIsClient } from "@/lib/use-client";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";

const ASSETS = [
  { symbol: "NVDA", label: "NVIDIA" },
  { symbol: "BTC-USD", label: "Bitcoin" },
  { symbol: "AAPL", label: "Apple" },
  { symbol: "GC=F", label: "Oro" },
  { symbol: "EC", label: "Ecopetrol" },
];
const AMOUNTS = [100, 1000, 10000];
const PERIODS = [
  { id: 90, label: "3 meses" },
  { id: 180, label: "6 meses" },
  { id: 365, label: "1 año" },
];

const W = 600;
const H = 220;

function Choice<T extends string | number>({ group, value, current, onPick, children }: { group: string; value: T; current: T; onPick: (v: T) => void; children: React.ReactNode }) {
  const active = value === current;
  return (
    <button
      type="button"
      onClick={() => onPick(value)}
      aria-pressed={active}
      className={cn(
        "relative isolate rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors",
        active ? "border-[var(--brand)]/50 text-white" : "border-white/10 text-slate-400 hover:border-white/25 hover:text-slate-200"
      )}
    >
      {active && <motion.span layoutId={`choice-${group}`} className="absolute inset-0 -z-10 rounded-lg bg-[var(--brand)]/10" />}
      {children}
    </button>
  );
}

export function WhatIf() {
  const t = useT();
  const WI = t.whatIf;
  const ready = useIsClient();
  const reduce = useReducedMotion();
  const [symbol, setSymbol] = useState("NVDA");
  const [amount, setAmount] = useState(1000);
  const [days, setDays] = useState(365);

  const data = useMemo(() => {
    if (!ready) return null;
    const closes = getDailyHistory(symbol, days).map((c) => c.close);
    const start = closes[0];
    const values = closes.map((c) => (c / start) * amount);
    const min = Math.min(...values, amount);
    const max = Math.max(...values, amount);
    const y = (v: number) => H - 12 - ((v - min) / (max - min || 1)) * (H - 30);
    const pts = values.map((v, i) => [(i / (values.length - 1)) * W, y(v)] as const);
    const line = pts.map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)}`).join(" ");
    const final = values[values.length - 1];
    return { line, area: `${line} L${W} ${H} L0 ${H} Z`, final, pct: ((final - amount) / amount) * 100, baseY: y(amount) };
  }, [ready, symbol, amount, days]);

  const fmt = useCallback((n: number) => formatUSD(n), []);
  const up = (data?.pct ?? 0) >= 0;
  const color = up ? "#4fd18b" : "#f2607a";
  const asset = { ...ASSETS.find((a) => a.symbol === symbol)!, label: WI.assets[symbol] ?? symbol };
  const period = { id: days, label: WI.periods[days] };

  return (
    <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
      <div className="space-y-7">
        <div>
          <p className="mb-2.5 text-xs font-medium uppercase tracking-[0.12em] text-slate-500">{WI.ifInvested}</p>
          <div className="flex flex-wrap gap-2">
            {AMOUNTS.map((a) => (
              <Choice key={a} group="amount" value={a} current={amount} onPick={setAmount}>
                {formatUSD(a, { decimals: 0 })}
              </Choice>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2.5 text-xs font-medium uppercase tracking-[0.12em] text-slate-500">{WI.in}</p>
          <div className="flex flex-wrap gap-2">
            {ASSETS.map((a) => (
              <Choice key={a.symbol} group="asset" value={a.symbol} current={symbol} onPick={setSymbol}>
                {WI.assets[a.symbol] ?? a.label}
              </Choice>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2.5 text-xs font-medium uppercase tracking-[0.12em] text-slate-500">{WI.ago}</p>
          <div className="flex flex-wrap gap-2">
            {PERIODS.map((p) => (
              <Choice key={p.id} group="period" value={p.id} current={days} onPick={setDays}>
                {WI.periods[p.id]}
              </Choice>
            ))}
          </div>
        </div>
      </div>

      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-end justify-between gap-3 px-6 pt-6">
          <div>
            <p className="text-sm text-slate-400">
              {WI.worthToday(formatUSD(amount, { decimals: 0 }), asset.label, period.label)}
            </p>
            <p className="mt-1 text-[40px] font-semibold leading-none tracking-tight text-white">
              {data ? <AnimatedNumber value={data.final} format={fmt} className="num" /> : <span className="num">US$ —</span>}
            </p>
          </div>
          {data && (
            <motion.span
              key={`${symbol}-${days}-${amount}`}
              initial={reduce ? false : { scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className={cn("num rounded-lg px-3 py-1.5 text-lg font-semibold", up ? "bg-gain-soft text-gain" : "bg-loss-soft text-loss")}
            >
              {formatPct(data.pct)}
            </motion.span>
          )}
        </div>
        <div className="relative mt-4 h-[220px]">
          {data && (
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-label={WI.chartAria(asset.label)}>
              <defs>
                <linearGradient id="whatif-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity="0.24" />
                  <stop offset="100%" stopColor={color} stopOpacity="0" />
                </linearGradient>
              </defs>
              <line x1="0" x2={W} y1={data.baseY} y2={data.baseY} stroke="rgba(148,163,184,0.35)" strokeDasharray="4 5" vectorEffect="non-scaling-stroke" />
              <motion.path key={`a-${symbol}-${days}`} d={data.area} fill="url(#whatif-area)" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5, duration: 0.6 }} />
              <motion.path
                key={`l-${symbol}-${days}`}
                d={data.line}
                fill="none"
                stroke={color}
                strokeWidth="2.5"
                vectorEffect="non-scaling-stroke"
                initial={reduce ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.1, ease: [0.65, 0, 0.35, 1] }}
              />
            </svg>
          )}
          <span className="absolute left-6 text-[10px] text-slate-500" style={{ top: data ? `calc(${(data.baseY / H) * 100}% - 16px)` : "50%" }}>
            {WI.invested}
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] px-6 py-4">
          <p className="text-[11px] text-slate-500">{WI.note}</p>
          <Link href="/register" className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--brand)]">
            {WI.cta}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
