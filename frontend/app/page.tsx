"use client";

import Link from "next/link";
import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, FlaskConical } from "lucide-react";

import { AnimatedNumber } from "@/components/landing/animated-number";
import { HeroTerminal } from "@/components/landing/hero-terminal";
import { MarketBackdrop } from "@/components/landing/market-backdrop";
import { WhatIf } from "@/components/landing/what-if";
import { PublicNav } from "@/components/landing/public-nav";
import { CurrencyMatrix, GlowCard, Magnetic, ScrollCue, ScrollProgress } from "@/components/landing/fx";
import { HowItWorks } from "@/components/landing/how-it-works";
import { ASSET_CLASS_COLORS, formatUSD } from "@/lib/format";
import { enterDemo } from "@/lib/mocks";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;
const SHOW_DEMO = process.env.NEXT_PUBLIC_DEMO_BUTTON !== "false";

function startDemo() {
  enterDemo();
  window.location.assign("/dashboard");
}

/** Aparece una sola vez al entrar en pantalla. */
function Reveal({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.55, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

const MARKETS = [
  { cls: "Acciones" as const, label: "Acciones y ETF", symbols: ["AAPL", "MSFT", "NVDA", "EC", "CIB", "SPY"] },
  { cls: "Cripto" as const, label: "Criptomonedas", symbols: ["BTC-USD", "ETH-USD", "SOL-USD"] },
  { cls: "Divisas" as const, label: "Divisas", symbols: ["EURUSD=X", "USDCOP=X"] },
  { cls: "Materias primas" as const, label: "Materias primas", symbols: ["GC=F", "CL=F"] },
];

const WORDS = [
  { text: "acciones", color: "#6aa7ee" },
  { text: "cripto", color: "#f08a5d" },
  { text: "oro", color: "#e0b341" },
  { text: "divisas", color: "#a79df0" },
];

const HERO_STATS = [
  { v: 4, f: (n: number) => Math.round(n).toString(), l: "clases de activo" },
  { v: 0, f: (n: number) => `$${Math.round(n)}`, l: "de riesgo real" },
  { v: 24, f: (n: number) => `${Math.round(n)}/7`, l: "mercado cripto" },
];

const TAPE: { s: string; n: string; c: keyof typeof ASSET_CLASS_COLORS }[] = [
  { s: "AAPL", n: "Apple", c: "Acciones" },
  { s: "BTC-USD", n: "Bitcoin", c: "Cripto" },
  { s: "NVDA", n: "NVIDIA", c: "Acciones" },
  { s: "GC=F", n: "Oro", c: "Materias primas" },
  { s: "EC", n: "Ecopetrol", c: "Acciones" },
  { s: "ETH-USD", n: "Ethereum", c: "Cripto" },
  { s: "EURUSD=X", n: "Euro / Dólar", c: "Divisas" },
  { s: "MSFT", n: "Microsoft", c: "Acciones" },
  { s: "CL=F", n: "Petróleo WTI", c: "Materias primas" },
  { s: "CIB", n: "Bancolombia", c: "Acciones" },
  { s: "SOL-USD", n: "Solana", c: "Cripto" },
  { s: "USDCOP=X", n: "Dólar / Peso", c: "Divisas" },
  { s: "SPY", n: "S&P 500 ETF", c: "Acciones" },
  { s: "TSLA", n: "Tesla", c: "Acciones" },
];

const ALLOCATION: { k: "Acciones" | "Cripto" | "Materias primas" | "Efectivo"; value: number; pct: number }[] = [
  { k: "Acciones", value: 50017, pct: 53.2 },
  { k: "Cripto", value: 15462, pct: 16.5 },
  { k: "Materias primas", value: 2611, pct: 2.8 },
  { k: "Efectivo", value: 25894, pct: 27.5 },
];

const fmtMoney = (n: number) => formatUSD(n, { decimals: 0 });
const fmtSignedPct = (n: number) => `${n >= 0 ? "+" : "−"}${Math.abs(n).toFixed(2).replace(".", ",")}%`;

const LEADERS = [
  { name: "HODL", tags: "BTC · ETH", perf: 16.73 },
  { name: "Crecimiento Tecnológico", tags: "NVDA · MSFT · AAPL", perf: 4.12 },
  { name: "Cuantitativo Balanceado", tags: "SPY · QQQ · GC=F", perf: -0.72 },
];

export default function Home() {
  const reduce = useReducedMotion();
  const [word, setWord] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setWord((w) => (w + 1) % WORDS.length), 2200);
    return () => clearInterval(t);
  }, [reduce]);

  // Foco de luz del hero que sigue al cursor.
  const px = useMotionValue(70);
  const py = useMotionValue(10);
  const spx = useSpring(px, { stiffness: 60, damping: 20 });
  const spy = useSpring(py, { stiffness: 60, damping: 20 });
  const spotlight = useMotionTemplate`radial-gradient(520px circle at ${spx}% ${spy}%, rgba(217,180,90,0.11), transparent 70%)`;
  const onSpot = (e: React.MouseEvent<HTMLElement>) => {
    if (reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set(((e.clientX - r.left) / r.width) * 100);
    py.set(((e.clientY - r.top) / r.height) * 100);
  };

  const enter = (delay: number) =>
    reduce ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, ease: EASE, delay } };

  return (
    <main className="relative overflow-x-clip bg-[var(--ink-0)]">
      <ScrollProgress />
      <PublicNav />

      {/* Hero */}
      <section className="relative flex min-h-[calc(100svh-4rem)] items-center overflow-hidden" onMouseMove={onSpot}>
        {/* foco de luz que sigue al cursor */}
        <motion.div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: spotlight }} />
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-60" />
        <MarketBackdrop />
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-16 px-5 pb-32 pt-14 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:pb-36 lg:pt-20">
          <div>
            <motion.p {...enter(0)} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-slate-300">
              <span className="status-dot-live" /> Simulador de inversión con precios de Yahoo Finance
            </motion.p>
            <motion.h1 {...enter(0.08)} className="mt-6 text-[40px] font-semibold leading-[1.06] tracking-[-0.035em] text-white sm:text-[56px]">
              Invierte en{" "}
              <span className="relative block h-[1.12em] overflow-hidden">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={WORDS[word].text}
                    initial={reduce ? false : { y: "105%" }}
                    animate={{ y: "0%" }}
                    exit={{ y: "-105%" }}
                    transition={{ duration: 0.38, ease: EASE }}
                    className="block pb-[0.08em]"
                    style={{ color: WORDS[word].color }}
                  >
                    {WORDS[word].text}
                  </motion.span>
                </AnimatePresence>
              </span>
              <span className="text-gold">sin arriesgar tu dinero.</span>
            </motion.h1>
            <motion.p {...enter(0.16)} className="mt-6 max-w-[34rem] text-[17px] leading-relaxed text-slate-400">
              Recarga dinero de práctica, arma portafolios y opera a precio de mercado. Cuando sepas qué estrategia te funciona, ya habrás cometido los errores gratis.
            </motion.p>
            <motion.div {...enter(0.24)} className="mt-9 flex flex-wrap items-center gap-3">
              <Magnetic>
              <Link href="/register" className="btn-primary group relative h-12 overflow-hidden px-6 text-[15px] shadow-[0_10px_40px_-10px_rgba(217,180,90,0.55)]">
                <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                Empieza gratis
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              </Magnetic>
              {SHOW_DEMO && (
                <button type="button" onClick={startDemo} className="btn-secondary h-12 px-6 text-[15px]">
                  <FlaskConical className="h-4 w-4 text-amber-300" />
                  Ver la demo en vivo
                </button>
              )}
            </motion.div>
            <motion.dl {...enter(0.32)} className="mt-12 grid max-w-md grid-cols-3 gap-6 border-t border-white/[0.07] pt-6">
              {HERO_STATS.map((st) => (
                <div key={st.l}>
                  <dt className="sr-only">{st.l}</dt>
                  <dd className="num text-2xl font-semibold text-white">
                    <AnimatedNumber value={st.v} from={0} format={st.f} duration={1.4} />
                  </dd>
                  <dd className="mt-0.5 text-xs text-slate-500">{st.l}</dd>
                </div>
              ))}
            </motion.dl>
          </div>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 30, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.9, ease: EASE, delay: 0.15 }}
          >
            <HeroTerminal />
          </motion.div>
        </div>
        <ScrollCue target="#como-funciona" />
      </section>

      {/* Cinta de activos */}
      <section aria-label="Activos disponibles" className="relative border-y border-white/[0.06] bg-[var(--ink-1)] py-5">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-[var(--ink-1)] to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-[var(--ink-1)] to-transparent" />
        {[TAPE, [...TAPE].reverse()].map((row, r) => (
          <div key={r} className={cn("ticker-wrap overflow-hidden", r === 1 && "mt-3")}>
            <div className={cn("flex w-max gap-3", r === 0 ? "ticker-track" : "ticker-track-reverse")}>
              {[...row, ...row].map((t, i) => (
                <span key={`${t.s}-${i}`} aria-hidden={i >= row.length} className="flex items-center gap-2.5 rounded-lg border border-white/[0.07] bg-[var(--ink-0)] px-3.5 py-2">
                  <span className="h-2 w-2 rounded-full" style={{ background: ASSET_CLASS_COLORS[t.c] }} />
                  <span className="ticker-sym text-white">{t.s}</span>
                  <span className="text-xs text-slate-500">{t.n}</span>
                </span>
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* ¿Y si hubieras invertido? */}
      <section className="border-b border-white/[0.06]">
        <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
          <Reveal className="max-w-2xl">
            <p className="text-sm font-medium text-[var(--brand)]">Juega con el tiempo</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-white sm:text-[40px] sm:leading-[1.1]">¿Y si hubieras invertido hace un año?</h2>
            <p className="mt-4 text-[17px] leading-relaxed text-slate-400">Elige un monto, un activo y un plazo, y mira el resultado al instante.</p>
          </Reveal>
          <Reveal className="mt-12" delay={0.1}>
            <WhatIf />
          </Reveal>
        </div>
      </section>

      {/* Cómo funciona */}
      <section id="como-funciona" className="relative scroll-mt-20 overflow-hidden border-t border-white/[0.06]">
        <div className="pointer-events-none absolute left-1/2 top-0 h-[480px] w-[900px] -translate-x-1/2 bg-[radial-gradient(closest-side,rgba(217,180,90,0.08),transparent)]" />
        <div className="relative mx-auto max-w-6xl px-5 py-28 sm:px-8">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--brand)]">Cómo funciona</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-0.03em] text-white sm:text-[48px] sm:leading-[1.05]">
              Tres pasos. Los mismos que sigue <span className="text-gold">un gestor de carteras</span>.
            </h2>
          </Reveal>
          <HowItWorks />
        </div>
      </section>

      {/* Banda de dinero */}
      <section className="relative overflow-hidden border-y border-white/[0.06] bg-[var(--ink-1)]">
        <CurrencyMatrix className="absolute inset-0 opacity-70 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)]" />
        <div className="relative mx-auto max-w-6xl px-5 py-32 text-center sm:px-8">
          <Reveal>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-slate-400">Tu capital de práctica</p>
            <p className="mt-6 text-[56px] font-semibold leading-none tracking-[-0.04em] sm:text-[112px]">
              <AnimatedNumber value={100000} from={0} format={fmtMoney} duration={2.2} className="num text-gold" />
            </p>
            <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-slate-300">
              listos para invertir hoy. Trátalos como si fueran tuyos: la diferencia es que aquí los errores no cuestan.
            </p>
            <div className="mt-10 flex justify-center">
              <Magnetic>
                <Link href="/register" className="btn-primary group h-12 px-7 text-[15px] shadow-[0_10px_50px_-10px_rgba(217,180,90,0.7)]">
                  Reclamar mis US$ 100.000
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </Magnetic>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Lectura del portafolio */}
      <section className="relative">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-28 sm:px-8 lg:grid-cols-2">
          <Reveal>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--brand)]">Análisis</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-0.03em] text-white sm:text-[44px] sm:leading-[1.08]">
              Ve dónde está <span className="text-gold">tu dinero</span> de verdad.
            </h2>
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-slate-400">
              El resumen junta todos tus portafolios: cuánto ganas sin vender, cómo se reparte tu dinero y qué posición pesa demasiado.
            </p>
            <ul className="mt-8 space-y-3 text-sm text-slate-300">
              {["Ganancia no realizada por activo y total", "Curva de valor que descuenta tus depósitos", "Aviso cuando una posición concentra el riesgo"].map((t, i) => (
                <motion.li
                  key={t}
                  className="flex items-start gap-3"
                  initial={reduce ? false : { opacity: 0, x: -12 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.2 + i * 0.12, duration: 0.5, ease: EASE }}
                >
                  <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand)] shadow-[0_0_8px_var(--brand)]" />
                  {t}
                </motion.li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.1}>
            <GlowCard className="p-6">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-300">Distribución del patrimonio</p>
                <span className="num text-xs text-slate-500">
                  <AnimatedNumber value={94034} from={0} format={fmtMoney} duration={1.6} />
                </span>
              </div>
              <div className="mt-5 flex h-3 gap-[2px] overflow-hidden rounded-full">
                {ALLOCATION.map((a, i) => (
                  <motion.span
                    key={a.k}
                    className="h-full origin-left"
                    style={{ width: `${a.pct}%`, background: ASSET_CLASS_COLORS[a.k] }}
                    initial={reduce ? false : { scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.9, ease: EASE, delay: i * 0.12 }}
                  />
                ))}
              </div>
              <ul className="mt-5 space-y-3 text-sm">
                {ALLOCATION.map((a) => (
                  <li key={a.k} className="flex items-center gap-3">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ background: ASSET_CLASS_COLORS[a.k] }} />
                    <span className="text-slate-300">{a.k}</span>
                    <span className="num ml-auto text-slate-400">
                      <AnimatedNumber value={a.value} from={0} format={fmtMoney} duration={1.4} />
                    </span>
                    <span className="num w-14 text-right font-medium text-white">{a.pct.toFixed(1).replace(".", ",")}%</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 rounded-lg border border-amber-300/15 bg-amber-300/[0.05] p-3 text-xs leading-relaxed text-slate-300">
                <span className="font-medium text-[var(--brand-hi)]">Concentración alta:</span> NVDA pesa 31% del portafolio tecnológico. Una caída del 20% restaría US$ 2.014.
              </div>
            </GlowCard>
          </Reveal>
        </div>
      </section>

      {/* Mercados */}
      <section id="mercados" className="scroll-mt-20 border-t border-white/[0.06] bg-[var(--ink-1)]">
        <div className="mx-auto max-w-6xl px-5 py-28 sm:px-8">
          <Reveal className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-xl">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--brand)]">Mercados</p>
              <h2 className="mt-4 text-3xl font-semibold tracking-[-0.03em] text-white sm:text-[44px] sm:leading-[1.08]">Cuatro mercados. Una sola cuenta.</h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-slate-400">Incluye la Bolsa de Colombia: Ecopetrol, Bancolombia y el dólar frente al peso.</p>
          </Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {MARKETS.map((m, i) => (
              <Reveal key={m.cls} delay={i * 0.08}>
                <GlowCard className="h-full p-6">
                  <div className="flex items-center justify-between">
                    <span className="h-1 w-8 rounded-full" style={{ background: ASSET_CLASS_COLORS[m.cls], boxShadow: `0 0 12px ${ASSET_CLASS_COLORS[m.cls]}` }} />
                    <span className="font-mono text-[10px] text-slate-500">0{i + 1}</span>
                  </div>
                  <h3 className="mt-5 font-semibold text-white">{m.label}</h3>
                  <Sparkline color={ASSET_CLASS_COLORS[m.cls]} seed={i + 1} />
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {m.symbols.map((s) => (
                      <span key={s} className="ticker-sym rounded-md border border-white/[0.08] bg-[var(--ink-0)] px-2 py-1 text-slate-300">
                        {s}
                      </span>
                    ))}
                  </div>
                </GlowCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Ranking */}
      <section className="border-t border-white/[0.06]">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-28 sm:px-8 lg:grid-cols-[1.1fr_1fr]">
          <Reveal className="order-2 lg:order-1">
            <GlowCard className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3">
                <span className="text-xs font-medium text-slate-400">Ranking público</span>
                <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-slate-500">
                  <span className="status-dot-live" /> Actualizado
                </span>
              </div>
              <ol className="divide-y divide-white/[0.05]">
                {LEADERS.map((l, i) => (
                  <motion.li
                    key={l.name}
                    className="flex items-center gap-4 px-5 py-4"
                    initial={reduce ? false : { opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.15 + i * 0.12, duration: 0.5, ease: EASE }}
                  >
                    <span className={cn("num flex h-7 w-7 items-center justify-center rounded-md text-xs font-semibold", i === 0 ? "bg-[var(--brand)] text-[var(--brand-ink)] shadow-[0_0_16px_rgba(217,180,90,0.5)]" : "bg-white/[0.05] text-slate-400")}>
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white">{l.name}</p>
                      <p className="ticker-sym text-[11px] font-normal text-slate-500">{l.tags}</p>
                    </div>
                    <span className={cn("num text-sm font-semibold", l.perf >= 0 ? "text-gain" : "text-loss")}>
                      <AnimatedNumber value={l.perf} from={0} format={fmtSignedPct} duration={1.3} />
                    </span>
                  </motion.li>
                ))}
              </ol>
            </GlowCard>
          </Reveal>
          <Reveal className="order-1 lg:order-2">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--brand)]">Comunidad</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-0.03em] text-white sm:text-[44px] sm:leading-[1.08]">
              Publica tu estrategia y <span className="text-gold">compite</span>.
            </h2>
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-slate-400">
              Haz público un portafolio para entrar al ranking. Los demás ven tus posiciones y tu rendimiento, nunca tu dinero ni tus datos.
            </p>
            <Link href="/public-portfolios" className="group mt-7 inline-flex items-center gap-1.5 text-sm font-medium text-white">
              Ver el ranking
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* Cierre */}
      <section className="relative overflow-hidden border-t border-white/[0.06]">
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 h-[620px] w-[620px] -translate-x-1/2 -translate-y-1/2">
          <div className="absolute inset-0 animate-[spin_18s_linear_infinite] rounded-full bg-[conic-gradient(from_0deg,transparent,rgba(217,180,90,0.35),transparent_40%,rgba(124,147,195,0.25),transparent_75%)] blur-3xl" />
        </div>
        <CurrencyMatrix density={30} className="absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_center,transparent_30%,black_80%)]" />
        <div className="relative mx-auto max-w-6xl px-5 py-36 text-center sm:px-8">
          <Reveal>
            <h2 className="mx-auto max-w-3xl text-[38px] font-semibold leading-[1.04] tracking-[-0.035em] text-white sm:text-[64px]">
              Tu primer portafolio,
              <br />
              <span className="text-gold">en menos de dos minutos.</span>
            </h2>
            <p className="mx-auto mt-6 max-w-md text-[17px] text-slate-400">Sin tarjeta. Sin riesgo. Con precios de mercado reales.</p>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <Magnetic>
                <Link href="/register" className="btn-primary group h-12 px-7 text-[15px] shadow-[0_10px_50px_-10px_rgba(217,180,90,0.7)]">
                  Crear cuenta gratis
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </Magnetic>
              {SHOW_DEMO && (
                <Magnetic strength={0.25}>
                  <button type="button" onClick={startDemo} className="btn-secondary h-12 px-7 text-[15px]">
                    Probar la demo
                  </button>
                </Magnetic>
              )}
            </div>
          </Reveal>
        </div>
      </section>
    </main>
  );
}

/** Mini gráfico que se dibuja al entrar en pantalla (decorativo, por clase de activo). */
function Sparkline({ color, seed }: { color: string; seed: number }) {
  const reduce = useReducedMotion();
  const pts = Array.from({ length: 24 }, (_, i) => {
    const v = 20 - i * 0.55 + Math.sin(i * 0.9 + seed * 1.7) * 5 + Math.sin(i * 0.33 + seed) * 3;
    return `${(i / 23) * 160},${Math.max(3, Math.min(37, v + 10))}`;
  });
  return (
    <svg viewBox="0 0 160 40" className="mt-4 h-10 w-full" aria-hidden preserveAspectRatio="none">
      <motion.polyline
        points={pts.join(" ")}
        fill="none"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        initial={reduce ? false : { pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.3, ease: EASE }}
        style={{ filter: `drop-shadow(0 0 6px ${color})` }}
      />
    </svg>
  );
}
