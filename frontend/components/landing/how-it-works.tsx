"use client";

// "Cómo funciona": línea de tiempo vertical que se llena de oro con el scroll.
// Cada paso trae un fragmento de la interfaz que se anima al entrar en pantalla.

import { motion, useInView, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { Check } from "lucide-react";
import { useRef } from "react";

import { AnimatedNumber } from "@/components/landing/animated-number";
import { GlowCard } from "@/components/landing/fx";
import { ASSET_CLASS_COLORS, formatUSD } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";

const EASE = [0.22, 1, 0.36, 1] as const;
const fmtUSD = (n: number) => formatUSD(n);

function WalletUI() {
  const H = useT().how;
  const reduce = useReducedMotion();
  return (
    <div className="rounded-xl border border-white/[0.07] bg-[var(--ink-0)] p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-500">{H.wallet}</p>
        <span className="chip text-[var(--brand-hi)]">USD</span>
      </div>
      <p className="mt-2 text-3xl font-semibold tracking-tight">
        <AnimatedNumber value={100000} from={0} format={fmtUSD} duration={1.8} className="num text-gold" />
      </p>
      <div className="mt-4 flex gap-2">
        <motion.span
          className="rounded-md bg-[var(--brand)] px-3 py-1.5 text-xs font-semibold text-[var(--brand-ink)]"
          animate={reduce ? undefined : { boxShadow: ["0 0 0 0 rgba(217,180,90,0.5)", "0 0 0 8px rgba(217,180,90,0)"] }}
          transition={{ duration: 1.8, repeat: Infinity }}
        >
          {H.topup}
        </motion.span>
        <span className="rounded-md border border-white/10 px-3 py-1.5 text-xs text-slate-300">{H.withdraw}</span>
      </div>
    </div>
  );
}

function StrategiesUI() {
  const H = useT().how;
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const reduce = useReducedMotion();
  const items = [
    { name: "Crecimiento Tecnológico", parts: [93, 7], colors: [ASSET_CLASS_COLORS.Acciones, ASSET_CLASS_COLORS.Efectivo], amount: 40000 },
    { name: "Dividendos Colombia", parts: [75, 11, 14], colors: [ASSET_CLASS_COLORS.Acciones, ASSET_CLASS_COLORS["Materias primas"], ASSET_CLASS_COLORS.Efectivo], amount: 25000 },
    { name: "Cripto Satélite", parts: [99, 1], colors: [ASSET_CLASS_COLORS.Cripto, ASSET_CLASS_COLORS.Efectivo], amount: 15000 },
  ];
  return (
    <div ref={ref} className="space-y-4 rounded-xl border border-white/[0.07] bg-[var(--ink-0)] p-5">
      {items.map((p, i) => (
        <div key={p.name}>
          <div className="flex items-baseline justify-between text-xs">
            <span className="text-slate-200">{H.strategies[p.name] ?? p.name}</span>
            <span className="num text-slate-500">{formatUSD(p.amount, { decimals: 0 })}</span>
          </div>
          <div className="mt-1.5 flex h-2 gap-[2px] overflow-hidden rounded-full bg-white/[0.04]">
            {p.parts.map((w, j) => (
              <motion.span
                key={j}
                className="h-full"
                style={{ background: p.colors[j] }}
                initial={reduce ? false : { width: 0 }}
                animate={inView ? { width: `${w}%` } : undefined}
                transition={{ duration: 0.9, ease: EASE, delay: 0.15 + i * 0.18 + j * 0.08 }}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function OrdersUI() {
  const H = useT().how;
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const reduce = useReducedMotion();
  const orders = [
    { side: "Compra límite", sym: "AAPL", px: "208,50", tone: "text-gain bg-gain-soft" },
    { side: "Venta límite", sym: "NVDA", px: "168,66", tone: "text-loss bg-loss-soft" },
    { side: "Compra", sym: "BTC-USD", px: "95.322,97", tone: "text-gain bg-gain-soft" },
  ];
  return (
    <div ref={ref} className="space-y-2.5 rounded-xl border border-white/[0.07] bg-[var(--ink-0)] p-5 text-xs">
      {orders.map((o, i) => (
        <motion.div
          key={o.sym}
          className="flex items-center justify-between gap-3"
          initial={reduce ? false : { opacity: 0, x: -14 }}
          animate={inView ? { opacity: 1, x: 0 } : undefined}
          transition={{ duration: 0.45, ease: EASE, delay: 0.2 + i * 0.35 }}
        >
          <span className="flex items-center gap-2">
            <span className={cn("rounded px-1.5 py-0.5 font-semibold", o.tone)}>{H.orders[o.side] ?? o.side}</span>
            <span className="ticker-sym text-white">{o.sym}</span>
          </span>
          <span className="flex items-center gap-2">
            <span className="num text-slate-400">@ {o.px}</span>
            <motion.span
              className="flex h-4 w-4 items-center justify-center rounded-full bg-gain-soft text-gain"
              initial={reduce ? false : { scale: 0 }}
              animate={inView ? { scale: 1 } : undefined}
              transition={{ type: "spring", stiffness: 400, damping: 14, delay: 0.55 + i * 0.35 }}
            >
              <Check className="h-2.5 w-2.5" />
            </motion.span>
          </span>
        </motion.div>
      ))}
      <motion.div
        className="flex items-center justify-between border-t border-white/[0.06] pt-3"
        initial={reduce ? false : { opacity: 0 }}
        animate={inView ? { opacity: 1 } : undefined}
        transition={{ delay: 1.5 }}
      >
        <span className="text-slate-500">{H.result}</span>
        <span className="num text-sm font-semibold text-gain">+US$ 1.340,53</span>
      </motion.div>
    </div>
  );
}

const STEPS = [
  {
    n: "01",
    title: "Recarga dinero de práctica",
    copy: "Tu billetera empieza vacía y la recargas cuando quieras. Es dinero ficticio: puedes equivocarte sin pagarlo.",
    ui: <WalletUI />,
  },
  {
    n: "02",
    title: "Separa tus estrategias",
    copy: "Un portafolio por idea —tecnología, dividendos, cripto— con el efectivo que quieras arriesgar en cada una.",
    ui: <StrategiesUI />,
  },
  {
    n: "03",
    title: "Opera y mide como un gestor",
    copy: "Compra a mercado o deja órdenes límite que se ejecutan solas. Cada portafolio mide su resultado frente a lo que aportaste.",
    ui: <OrdersUI />,
  },
];

export function HowItWorks() {
  const H = useT().how;
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 70%", "end 60%"] });
  const fill = useSpring(scrollYProgress, { stiffness: 90, damping: 25 });

  return (
    <div ref={ref} className="relative mt-16">
      {/* raíl de la línea de tiempo */}
      <div className="absolute bottom-0 left-[19px] top-0 w-px bg-white/[0.08] md:left-1/2" aria-hidden />
      <motion.div
        aria-hidden
        className="absolute left-[19px] top-0 w-px origin-top bg-gradient-to-b from-[var(--brand-hi)] via-[var(--brand)] to-[var(--brand-lo)] shadow-[0_0_14px_rgba(217,180,90,0.8)] md:left-1/2"
        style={{ scaleY: reduce ? 1 : fill, height: "100%" }}
      />
      <ol className="space-y-20">
        {STEPS.map((s, i) => {
          const left = i % 2 === 0;
          return (
            <li key={s.n} className="relative grid gap-8 pl-14 md:grid-cols-2 md:gap-16 md:pl-0">
              {/* nodo */}
              <motion.span
                aria-hidden
                className="absolute left-[19px] top-1 flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full border border-[var(--brand)]/50 bg-[var(--ink-0)] md:left-1/2"
                initial={reduce ? false : { scale: 0.4, opacity: 0 }}
                whileInView={{ scale: 1, opacity: 1 }}
                viewport={{ once: true, margin: "-120px" }}
                transition={{ type: "spring", stiffness: 260, damping: 18 }}
              >
                <span className="num font-mono text-xs font-semibold text-[var(--brand-hi)]">{s.n}</span>
                <span className="absolute inset-0 animate-ping rounded-full border border-[var(--brand)]/30 [animation-duration:2.4s]" />
              </motion.span>

              <motion.div
                className={cn("md:pt-1", left ? "md:pr-10 md:text-right" : "md:order-2 md:pl-10")}
                initial={reduce ? false : { opacity: 0, x: left ? -30 : 30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.7, ease: EASE }}
              >
                <span className="font-mono text-[64px] font-semibold leading-none text-transparent [-webkit-text-stroke:1px_rgba(217,180,90,0.35)]">{s.n}</span>
                <h3 className="mt-3 text-2xl font-semibold tracking-tight text-white">{H.steps[i].title}</h3>
                <p className={cn("mt-3 max-w-md text-[15px] leading-relaxed text-slate-400", left && "md:ml-auto")}>{H.steps[i].copy}</p>
              </motion.div>

              <motion.div
                className={cn(left ? "md:pl-10" : "md:order-1 md:pr-10")}
                initial={reduce ? false : { opacity: 0, y: 30, rotateX: 12 }}
                whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.8, ease: EASE, delay: 0.1 }}
                style={{ transformPerspective: 900 }}
              >
                <GlowCard className="p-3">{s.ui}</GlowCard>
              </motion.div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
