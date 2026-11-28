"use client";

// Vista del producto para el hero: la interfaz real de la app con datos del modo demo.
// La curva avanza en vivo, las cifras cuentan, llegan órdenes ejecutadas y dos tarjetas
// flotan con parallax según el ratón. Todo se desactiva con prefers-reduced-motion.

import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { Bell, CheckCircle2, TrendingUp } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { LogoMark } from "@/components/brand/logo";
import { AnimatedNumber } from "@/components/landing/animated-number";
import { getLivePrice } from "@/lib/mocks/market";
import { formatPct, formatPrice, formatUSD } from "@/lib/format";
import { useIsClient } from "@/lib/use-client";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";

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
  { side: "Compra", symbol: "GC=F", qty: 1 },
];

const W = 520;
const H = 150;
const POINTS = 64;

// Paseo aleatorio suave y determinista para la curva inicial (igual en servidor y cliente).
function seededWalk(n: number, start: number) {
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const out = [start];
  for (let i = 1; i < n; i++) out.push(out[i - 1] * (1 + (rand() - 0.46) * 0.012));
  return out;
}

export function HeroTerminal() {
  const t = useT();
  const T = t.terminal;
  const ready = useIsClient();
  const reduce = useReducedMotion();
  const [tick, setTick] = useState(0);
  const [series, setSeries] = useState<number[]>(() => seededWalk(POINTS, 24000));
  const [fills, setFills] = useState<{ id: number; side: string; symbol: string; qty: number; price: number }[]>([]);
  const fillId = useRef(0);

  // Latido del "mercado": nuevo punto en la curva y precios que se mueven.
  useEffect(() => {
    if (!ready || reduce) return;
    const t = setInterval(() => {
      setTick((n) => n + 1);
      setSeries((s) => {
        const last = s[s.length - 1];
        return [...s.slice(1), last * (1 + (Math.random() - 0.45) * 0.01)];
      });
    }, 1600);
    return () => clearInterval(t);
  }, [ready, reduce]);

  // Órdenes ejecutadas que se apilan y desaparecen.
  useEffect(() => {
    if (!ready) return;
    const push = () => {
      const f = FILLS[fillId.current % FILLS.length];
      const item = { ...f, id: fillId.current++, price: getLivePrice(f.symbol) };
      setFills((list) => [...list.slice(-1), item]);
      setTimeout(() => setFills((list) => list.filter((x) => x.id !== item.id)), 4200);
    };
    const first = setTimeout(push, 1800);
    const t = setInterval(push, 3600);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [ready]);

  const geom = useMemo(() => {
    const min = Math.min(...series);
    const max = Math.max(...series);
    const pts = series.map((v, i) => [(i / (series.length - 1)) * W, H - 10 - ((v - min) / (max - min || 1)) * (H - 28)] as const);
    const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
    return { line, area: `${line} L${W} ${H} L0 ${H} Z`, end: pts[pts.length - 1] };
  }, [series]);

  const first = series[0];
  const last = series[series.length - 1];
  const pct = ((last - first) / first) * 100;
  const up = pct >= 0;
  const color = up ? "#4fd18b" : "#f2607a";

  const rows = useMemo(() => {
    if (!ready) return HOLDINGS.map((h) => ({ ...h, price: 0, change: 0 }));
    return HOLDINGS.map((h, i) => {
      const base = getLivePrice(h.symbol);
      // Pequeña oscilación visual para que cada "tick" se note en pantalla.
      const price = base * (1 + Math.sin(tick * 1.7 + i * 2) * 0.0015);
      return { ...h, price, change: Math.sin(i * 3.1) * 2.4 + Math.sin(tick / 3 + i) * 0.35 };
    });
  }, [ready, tick]);

  // Parallax de las tarjetas flotantes y ligera inclinación de la ventana.
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 80, damping: 20 });
  const sy = useSpring(my, { stiffness: 80, damping: 20 });
  const cardAX = useTransform(sx, (v) => v * -18);
  const cardAY = useTransform(sy, (v) => v * -14);
  const cardBX = useTransform(sx, (v) => v * 22);
  const cardBY = useTransform(sy, (v) => v * 16);
  const frameRX = useTransform(sy, (v) => v * -3);
  const frameRY = useTransform(sx, (v) => v * 4);

  const onMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (reduce) return;
      const r = e.currentTarget.getBoundingClientRect();
      mx.set((e.clientX - r.left) / r.width - 0.5);
      my.set((e.clientY - r.top) / r.height - 0.5);
    },
    [mx, my, reduce]
  );
  const onLeave = useCallback(() => {
    mx.set(0);
    my.set(0);
  }, [mx, my]);

  const fmtUSD = useCallback((n: number) => formatUSD(n), []);

  return (
    <div className="relative [perspective:1400px]" onMouseMove={onMove} onMouseLeave={onLeave}>
      {/* Tarjeta flotante: orden límite */}
      <motion.div
        style={{ x: cardAX, y: cardAY }}
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2, duration: 0.6 }}
        className="absolute -left-6 top-28 z-20 hidden w-52 rounded-lg border border-white/10 bg-[var(--ink-2)]/95 p-3 shadow-2xl backdrop-blur lg:block xl:-left-16"
      >
        <div className="flex items-center gap-2 text-[11px] font-medium text-amber-200">
          <Bell className="h-3.5 w-3.5" /> {T.pending}
        </div>
        <p className="mt-1.5 text-xs text-slate-300">
          {T.pendingBody("AAPL", "").a} <span className="ticker-sym text-white">AAPL</span> {T.pendingBody("AAPL", "").b} <span className="num text-white">{formatPrice(208.5)}</span>
        </p>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/[0.06]">
          <motion.div
            className="h-full bg-amber-300/80"
            initial={{ width: "20%" }}
            animate={{ width: reduce ? "62%" : ["20%", "74%", "48%", "62%"] }}
            transition={{ duration: 6, repeat: Infinity, repeatType: "reverse" }}
          />
        </div>
      </motion.div>

      {/* Tarjeta flotante: rendimiento */}
      <motion.div
        style={{ x: cardBX, y: cardBY }}
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5, duration: 0.6 }}
        className="absolute -right-4 -top-7 z-20 hidden items-center gap-3 rounded-lg border border-white/10 bg-[var(--ink-2)]/95 px-3.5 py-2.5 shadow-2xl backdrop-blur sm:flex xl:-right-10"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-gain-soft">
          <TrendingUp className="h-4 w-4 text-gain" />
        </span>
        <div>
          <p className="text-[11px] text-slate-400">{T.cryptoSat}</p>
          <p className="num text-sm font-semibold text-gain">+21,07 %</p>
        </div>
      </motion.div>

      <motion.div
        style={{ rotateX: frameRX, rotateY: frameRY }}
        className="relative overflow-hidden rounded-xl border border-white/10 bg-[var(--ink-1)] shadow-[0_40px_120px_-20px_rgba(0,0,0,0.8)]"
      >
        <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-amber-100/40 to-transparent" />

        <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <LogoMark className="h-4 w-7 shrink-0" />
            <span className="truncate text-xs font-medium text-slate-300">{T.portfolio}</span>
          </div>
          <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[10px] font-semibold uppercase tracking-wide text-slate-400">
            <span className="status-dot-live" /> {T.live}
          </span>
        </div>

        <div className="px-5 pt-4">
          <p className="text-[11px] text-slate-500">{T.value}</p>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-3">
            {ready ? (
              <AnimatedNumber value={last} format={fmtUSD} duration={1.2} className="num text-[30px] font-semibold tracking-tight text-white" />
            ) : (
              <span className="num text-[30px] font-semibold tracking-tight text-white">{formatUSD(last)}</span>
            )}
            <span className={cn("num text-sm font-medium transition-colors", up ? "text-gain" : "text-loss")}>
              {formatPct(pct)} <span className="font-normal text-slate-500">{T.today}</span>
            </span>
          </div>
        </div>

        <div className="relative mt-2 h-[150px]">
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
            <defs>
              <linearGradient id="hero-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity="0.25" />
                <stop offset="100%" stopColor={color} stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0.25, 0.5, 0.75].map((f) => (
              <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="rgba(148,163,184,0.08)" vectorEffect="non-scaling-stroke" />
            ))}
            <path d={geom.area} fill="url(#hero-area)" />
            <motion.path
              d={geom.line}
              stroke={color}
              strokeWidth="2"
              fill="none"
              vectorEffect="non-scaling-stroke"
              initial={reduce ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.6, ease: [0.65, 0, 0.35, 1], delay: 0.3 }}
            />
          </svg>
          <span
            className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-700"
            style={{ left: `${(geom.end[0] / W) * 100}%`, top: `${(geom.end[1] / H) * 100}%`, background: color, boxShadow: `0 0 0 6px ${color}22, 0 0 18px ${color}` }}
          />
        </div>

        <table className="data-table text-[13px]">
          <thead>
            <tr>
              <th>{T.cols.asset}</th>
              <th className="text-right">{T.cols.price}</th>
              <th className="text-right">{T.cols.change}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.symbol}>
                <td className="py-2.5">
                  <span className="ticker-sym text-white">{r.symbol}</span>
                  <span className="ml-2 text-[11px] text-slate-500">{T.names[r.symbol] ?? r.name}</span>
                </td>
                <td className="py-2.5 text-right">
                  <motion.span
                    key={`${r.symbol}-${tick}`}
                    initial={reduce || !ready || tick === 0 ? false : { backgroundColor: Math.cos(tick * 1.7 + i * 2) >= 0 ? "rgba(52,211,153,0.22)" : "rgba(251,113,133,0.22)" }}
                    animate={{ backgroundColor: "rgba(0,0,0,0)" }}
                    transition={{ duration: 1.1 }}
                    className="num rounded px-1 text-slate-100"
                  >
                    {ready ? formatPrice(r.price) : "—"}
                  </motion.span>
                </td>
                <td className={cn("num py-2.5 text-right font-medium", r.change >= 0 ? "text-gain" : "text-loss")}>{ready ? formatPct(r.change) : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </motion.div>

      <div className="pointer-events-none absolute -bottom-6 left-4 right-4 z-30 flex flex-col items-end gap-2 sm:-right-6 sm:left-auto" aria-live="polite">
        <AnimatePresence initial={false}>
          {fills.map((f) => (
            <motion.div
              key={f.id}
              layout
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center gap-3 rounded-lg border border-white/10 bg-[var(--ink-2)] px-3.5 py-2.5 shadow-2xl"
            >
              <CheckCircle2 className="h-4 w-4 text-gain" />
              <div className="text-xs">
                <p className="font-medium text-white">{T.executed(T.sides[f.side] ?? f.side)}</p>
                <p className="num text-slate-400">
                  {f.qty} {f.symbol} a {formatPrice(f.price)}
                </p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
