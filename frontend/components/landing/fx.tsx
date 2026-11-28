"use client";

// Efectos de la landing. Todo respeta prefers-reduced-motion.

import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { useCallback, useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

/** Barra dorada fina arriba que se llena según el scroll de la página. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.3 });
  return (
    <motion.div
      aria-hidden
      className="fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-gradient-to-r from-[var(--brand-lo)] via-[var(--brand)] to-[var(--brand-hi)] shadow-[0_0_12px_rgba(217,180,90,0.6)]"
      style={{ scaleX }}
    />
  );
}

/** Indicador "desliza" al pie del hero: ratón con rueda animada; desaparece al empezar a bajar. */
export function ScrollCue({ target, label = "Desliza para descubrir más" }: { target: string; label?: string }) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const opacity = useTransform(scrollY, [0, 160], [1, 0]);
  const y = useTransform(scrollY, [0, 160], [0, 16]);
  return (
    <motion.button
      type="button"
      style={{ opacity, y }}
      onClick={() => document.querySelector(target)?.scrollIntoView({ behavior: "smooth", block: "start" })}
      className="group absolute bottom-8 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400 transition-colors hover:text-[var(--brand-hi)]"
      aria-label={label}
    >
      <span className="relative flex h-10 w-6 justify-center rounded-full border border-white/25 transition-colors group-hover:border-[var(--brand)]">
        <motion.span
          className="mt-2 h-2 w-1 rounded-full bg-[var(--brand)]"
          animate={reduce ? undefined : { y: [0, 12, 0], opacity: [1, 0.2, 1] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
        />
      </span>
      <span>{label}</span>
      <motion.span animate={reduce ? undefined : { y: [0, 4, 0] }} transition={{ duration: 1.6, repeat: Infinity }}>
        <ChevronDown className="h-4 w-4" />
      </motion.span>
    </motion.button>
  );
}

/**
 * Tarjeta con brillo que sigue al cursor y borde dorado animado al pasar el ratón.
 * El borde usa un conic-gradient que gira (ver .glow-card en globals.css).
 */
export function GlowCard({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  }, []);
  return (
    <div ref={ref} onMouseMove={onMove} className={cn("glow-card", className)}>
      {children}
    </div>
  );
}

/** Botón "magnético": se desplaza un poco hacia el cursor cuando está cerca. */
export function Magnetic({ children, strength = 0.35 }: { children: React.ReactNode; strength?: number }) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 15 });
  const sy = useSpring(y, { stiffness: 220, damping: 15 });
  return (
    <motion.span
      className="inline-flex"
      style={{ x: sx, y: sy }}
      onMouseMove={(e) => {
        if (reduce) return;
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * strength);
        y.set((e.clientY - (r.top + r.height / 2)) * strength);
      }}
      onMouseLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.span>
  );
}

/**
 * Matriz de símbolos de divisa ($ € £ ¥ ₿) en dorado que destellan al azar, inspirada en el
 * fondo de caracteres de Griffin. Canvas: una sola capa, ~30 fps, pausa fuera de pantalla.
 */
export function CurrencyMatrix({ className, density = 22 }: { className?: string; density?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const glyphs = ["$", "€", "£", "¥", "₿", "%", "+", "·"];
    let cols = 0;
    let rows = 0;
    let cells: { g: string; a: number; t: number }[] = [];
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const { width, height } = canvas.getBoundingClientRect();
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(width / density);
      rows = Math.ceil(height / density);
      cells = Array.from({ length: cols * rows }, () => ({ g: glyphs[(Math.random() * glyphs.length) | 0], a: Math.random() * 0.25, t: Math.random() * 0.25 }));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);

    let raf = 0;
    let last = 0;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (!visible || now - last < 33) return;
      last = now;
      const { width, height } = canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, width, height);
      ctx.font = `500 ${Math.round(density * 0.55)}px "JetBrains Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        if (!reduce && Math.random() < 0.004) c.t = 0.55 + Math.random() * 0.45; // destello
        if (!reduce && Math.random() < 0.002) c.g = glyphs[(Math.random() * glyphs.length) | 0];
        c.a += (c.t - c.a) * 0.08;
        if (c.t > 0.3) c.t *= 0.965;
        const x = (i % cols) * density + density / 2;
        const y = Math.floor(i / cols) * density + density / 2;
        ctx.fillStyle = c.a > 0.45 ? `rgba(243,220,155,${c.a})` : `rgba(217,180,90,${c.a * 0.7})`;
        ctx.fillText(c.g, x, y);
      }
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [density, reduce]);

  return <canvas ref={ref} aria-hidden className={cn("pointer-events-none h-full w-full", className)} />;
}
