"use client";

import Link from "next/link";
import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, FlaskConical } from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { AnimatedNumber } from "@/components/landing/animated-number";
import { HeroTerminal } from "@/components/landing/hero-terminal";
import { MarketBackdrop } from "@/components/landing/market-backdrop";
import { WhatIf } from "@/components/landing/what-if";
import { ASSET_CLASS_COLORS } from "@/lib/format";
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

const STEPS = [
  {
    n: "01",
    title: "Recarga dinero de práctica",
    copy: "Tu billetera empieza vacía y la recargas cuando quieras. Es dinero ficticio: puedes equivocarte sin pagarlo.",
    ui: (
      <div className="rounded-lg border border-white/[0.07] bg-[var(--ink-0)] p-4">
        <p className="text-[11px] text-slate-500">Billetera</p>
        <p className="num mt-1 text-xl font-semibold text-white">US$ 100.000,00</p>
        <div className="mt-3 flex gap-2">
          <span className="rounded-md bg-[var(--brand)] px-2.5 py-1 text-[11px] font-semibold text-[var(--brand-ink)]">Recargar</span>
          <span className="rounded-md border border-white/10 px-2.5 py-1 text-[11px] text-slate-300">Retirar</span>
        </div>
      </div>
    ),
  },
  {
    n: "02",
    title: "Separa tus estrategias",
    copy: "Crea un portafolio por idea —tecnología, dividendos, cripto— y asígnale el efectivo que quieras arriesgar en cada una.",
    ui: (
      <div className="space-y-2.5 rounded-lg border border-white/[0.07] bg-[var(--ink-0)] p-4">
        {[
          { name: "Crecimiento Tecnológico", parts: [93, 7], colors: [ASSET_CLASS_COLORS.Acciones, ASSET_CLASS_COLORS.Efectivo] },
          { name: "Dividendos Colombia", parts: [75, 11, 14], colors: [ASSET_CLASS_COLORS.Acciones, ASSET_CLASS_COLORS["Materias primas"], ASSET_CLASS_COLORS.Efectivo] },
          { name: "Cripto Satélite", parts: [99, 1], colors: [ASSET_CLASS_COLORS.Cripto, ASSET_CLASS_COLORS.Efectivo] },
        ].map((p) => (
          <div key={p.name}>
            <p className="text-[11px] text-slate-300">{p.name}</p>
            <div className="mt-1 flex h-1.5 gap-[2px] overflow-hidden rounded-full">
              {p.parts.map((w, i) => (
                <span key={i} style={{ width: `${w}%`, background: p.colors[i] }} />
              ))}
            </div>
          </div>
        ))}
      </div>
    ),
  },
  {
    n: "03",
    title: "Opera y mide como un gestor",
    copy: "Compra a mercado o deja órdenes límite. Cada portafolio muestra su resultado frente a lo que aportaste, no frente a lo que depositaste.",
    ui: (
      <div className="space-y-2 rounded-lg border border-white/[0.07] bg-[var(--ink-0)] p-4 text-[11px]">
        <div className="flex items-center justify-between">
          <span><span className="rounded bg-gain-soft px-1.5 py-0.5 font-semibold text-gain">Compra límite</span> <span className="ticker-sym ml-1 text-white">AAPL</span></span>
          <span className="num text-slate-400">@ 208,50</span>
        </div>
        <div className="flex items-center justify-between">
          <span><span className="rounded bg-loss-soft px-1.5 py-0.5 font-semibold text-loss">Venta límite</span> <span className="ticker-sym ml-1 text-white">NVDA</span></span>
          <span className="num text-slate-400">@ 168,66</span>
        </div>
        <div className="flex items-center justify-between border-t border-white/[0.06] pt-2">
          <span className="text-slate-500">Resultado vs. aportado</span>
          <span className="num font-semibold text-gain">+US$ 1.340,53</span>
        </div>
      </div>
    ),
  },
];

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
  const spotlight = useMotionTemplate`radial-gradient(520px circle at ${spx}% ${spy}%, rgba(62,224,161,0.10), transparent 70%)`;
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
      {/* Navegación */}
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[var(--ink-0)]/80 backdrop-blur-xl" style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}>
        <nav className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-5 sm:px-8">
          <Link href="/" aria-label="Capital Fourge, inicio">
            <Logo size="md" />
          </Link>
          <div className="hidden items-center gap-6 text-sm text-slate-400 md:flex">
            <a href="#como-funciona" className="transition-colors hover:text-white">Cómo funciona</a>
            <a href="#mercados" className="transition-colors hover:text-white">Mercados</a>
            <Link href="/public-portfolios" className="transition-colors hover:text-white">Ranking</Link>
            <Link href="/about" className="transition-colors hover:text-white">Nosotros</Link>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/login" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition hover:text-white sm:block">
              Ingresar
            </Link>
            <Link href="/register" className="btn-primary h-9">
              Crear cuenta
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden" onMouseMove={onSpot}>
        {/* foco de luz que sigue al cursor */}
        <motion.div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: spotlight }} />
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-60" />
        <MarketBackdrop />
        <div className="relative mx-auto grid max-w-6xl items-center gap-16 px-5 pb-28 pt-14 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:pb-36 lg:pt-20">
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
              sin arriesgar tu dinero.
            </motion.h1>
            <motion.p {...enter(0.16)} className="mt-6 max-w-[34rem] text-[17px] leading-relaxed text-slate-400">
              Recarga dinero de práctica, arma portafolios y opera a precio de mercado. Cuando sepas qué estrategia te funciona, ya habrás cometido los errores gratis.
            </motion.p>
            <motion.div {...enter(0.24)} className="mt-9 flex flex-wrap items-center gap-3">
              <Link href="/register" className="btn-primary group relative h-12 overflow-hidden px-6 text-[15px] shadow-[0_10px_40px_-10px_rgba(62,224,161,0.6)]">
                <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                Empieza gratis
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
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
      <section id="como-funciona" className="scroll-mt-20 border-t border-white/[0.06]">
        <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
          <Reveal className="max-w-2xl">
            <p className="text-sm font-medium text-[var(--brand)]">Cómo funciona</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-white sm:text-[40px] sm:leading-[1.1]">
              Tres pasos, los mismos que sigue un gestor de carteras.
            </h2>
          </Reveal>
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={i * 0.08}>
                <article className="panel flex h-full flex-col p-6 transition duration-200 hover:-translate-y-0.5 hover:border-white/20">
                  <span className="num font-mono text-xs text-slate-500">{s.n}</span>
                  <h3 className="mt-3 text-lg font-semibold text-white">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{s.copy}</p>
                  <div className="mt-6 flex-1" />
                  {s.ui}
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Lectura del portafolio */}
      <section className="border-t border-white/[0.06] bg-[var(--ink-1)]">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-24 sm:px-8 lg:grid-cols-2">
          <Reveal>
            <p className="text-sm font-medium text-[var(--brand)]">Análisis</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-white sm:text-[40px] sm:leading-[1.1]">Ve en qué estás expuesto de verdad.</h2>
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-slate-400">
              El resumen junta todos tus portafolios: cuánto ganas sin vender, cómo se reparte tu dinero y qué posición pesa demasiado.
            </p>
            <ul className="mt-8 space-y-3 text-sm text-slate-300">
              {["Ganancia no realizada por activo y total", "Curva de valor que descuenta tus depósitos", "Aviso cuando una posición concentra el riesgo"].map((t) => (
                <li key={t} className="flex items-start gap-3">
                  <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand)]" />
                  {t}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="panel p-6">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-300">Distribución del patrimonio</p>
                <span className="num text-xs text-slate-500">US$ 94.034</span>
              </div>
              <div className="mt-5 flex h-3 gap-[2px] overflow-hidden rounded-full">
                {[
                  ["Acciones", 53.2],
                  ["Cripto", 16.5],
                  ["Materias primas", 2.8],
                  ["Efectivo", 27.5],
                ].map(([k, w]) => (
                  <motion.span
                    key={k as string}
                    className="h-full origin-left"
                    style={{ width: `${w}%`, background: ASSET_CLASS_COLORS[k as keyof typeof ASSET_CLASS_COLORS] }}
                    initial={reduce ? false : { scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.9, ease: EASE }}
                  />
                ))}
              </div>
              <ul className="mt-5 space-y-3 text-sm">
                {[
                  ["Acciones", "US$ 50.017", "53,2%"],
                  ["Cripto", "US$ 15.462", "16,5%"],
                  ["Materias primas", "US$ 2.611", "2,8%"],
                  ["Efectivo", "US$ 25.894", "27,5%"],
                ].map(([k, v, p]) => (
                  <li key={k} className="flex items-center gap-3">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ background: ASSET_CLASS_COLORS[k as keyof typeof ASSET_CLASS_COLORS] }} />
                    <span className="text-slate-300">{k}</span>
                    <span className="num ml-auto text-slate-400">{v}</span>
                    <span className="num w-14 text-right font-medium text-white">{p}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 rounded-lg border border-white/[0.06] bg-[var(--ink-2)] p-3 text-xs leading-relaxed text-slate-400">
                <span className="font-medium text-amber-200">Concentración alta:</span> NVDA pesa 31% del portafolio tecnológico. Una caída del 20% restaría US$ 2.014.
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Mercados */}
      <section id="mercados" className="scroll-mt-20 border-t border-white/[0.06]">
        <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
          <Reveal className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-xl">
              <p className="text-sm font-medium text-[var(--brand)]">Mercados</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-white sm:text-[40px] sm:leading-[1.1]">Cuatro clases de activo, una sola cuenta.</h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-slate-400">Incluye la Bolsa de Colombia: Ecopetrol, Bancolombia y el dólar frente al peso.</p>
          </Reveal>
          <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-white/[0.07] bg-white/[0.07] sm:grid-cols-2 lg:grid-cols-4">
            {MARKETS.map((m, i) => (
              <Reveal key={m.cls} delay={i * 0.06} className="bg-[var(--ink-1)] p-6">
                <span className="block h-1 w-8 rounded-full" style={{ background: ASSET_CLASS_COLORS[m.cls] }} />
                <h3 className="mt-5 font-semibold text-white">{m.label}</h3>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {m.symbols.map((s) => (
                    <span key={s} className="ticker-sym rounded-md border border-white/[0.08] bg-[var(--ink-0)] px-2 py-1 text-slate-300">
                      {s}
                    </span>
                  ))}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Ranking */}
      <section className="border-t border-white/[0.06] bg-[var(--ink-1)]">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-24 sm:px-8 lg:grid-cols-[1.1fr_1fr]">
          <Reveal className="order-2 lg:order-1">
            <ol className="panel divide-y divide-white/[0.05] overflow-hidden">
              {LEADERS.map((l, i) => (
                <li key={l.name} className="flex items-center gap-4 px-5 py-4">
                  <span className={cn("num flex h-7 w-7 items-center justify-center rounded-md text-xs font-semibold", i === 0 ? "bg-amber-300/15 text-amber-200" : "bg-white/[0.05] text-slate-400")}>
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white">{l.name}</p>
                    <p className="ticker-sym text-[11px] font-normal text-slate-500">{l.tags}</p>
                  </div>
                  <span className={cn("num text-sm font-semibold", l.perf >= 0 ? "text-gain" : "text-loss")}>
                    {l.perf >= 0 ? "+" : "−"}
                    {Math.abs(l.perf).toFixed(2)}%
                  </span>
                </li>
              ))}
            </ol>
          </Reveal>
          <Reveal className="order-1 lg:order-2">
            <p className="text-sm font-medium text-[var(--brand)]">Comunidad</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-white sm:text-[40px] sm:leading-[1.1]">Publica tu estrategia y compárala.</h2>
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
      <section className="border-t border-white/[0.06]">
        <div className="mx-auto max-w-6xl px-5 py-28 text-center sm:px-8">
          <Reveal>
            <h2 className="mx-auto max-w-3xl text-[34px] font-semibold leading-[1.08] tracking-[-0.03em] text-white sm:text-[52px]">
              Tu primer portafolio,
              <br />
              <span className="text-slate-500">en menos de dos minutos.</span>
            </h2>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <Link href="/register" className="btn-primary group h-11 px-6">
                Crear cuenta gratis
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              {SHOW_DEMO && (
                <button type="button" onClick={startDemo} className="btn-secondary h-11 px-6">
                  Probar la demo
                </button>
              )}
            </div>
          </Reveal>
        </div>
      </section>
    </main>
  );
}
