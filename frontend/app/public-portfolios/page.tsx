"use client";

import { useMemo, useState } from "react";
import { gql, useQuery } from "@apollo/client";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Crown, Search, Trophy } from "lucide-react";
import Link from "next/link";

import { PublicNav } from "@/components/landing/public-nav";
import { AnimatedNumber } from "@/components/landing/animated-number";
import { GlowCard, Magnetic } from "@/components/landing/fx";
import { cn } from "@/lib/utils";

const GET_LEADERBOARD = gql`
  query GetLeaderboard {
    leaderboard {
      id
      name
      performance
      shareSlug
      positions {
        id
        symbol
      }
    }
  }
`;

interface LeaderboardEntry {
  id: string;
  name: string;
  performance: number;
  shareSlug: string;
  positions: { symbol: string }[];
}

const EASE = [0.22, 1, 0.36, 1] as const;
const fmtPct = (n: number) => `${n >= 0 ? "+" : "−"}${Math.abs(n).toFixed(2).replace(".", ",")}%`;

// Orden visual del podio: 2.º, 1.º, 3.º
const PODIUM = [
  { place: 1, h: "sm:h-44", ring: "from-slate-200 to-slate-400", label: "Plata" },
  { place: 0, h: "sm:h-56", ring: "from-[var(--brand-hi)] to-[var(--brand-lo)]", label: "Oro" },
  { place: 2, h: "sm:h-36", ring: "from-orange-300 to-orange-600", label: "Bronce" },
];

export default function PublicPortfoliosPage() {
  const reduce = useReducedMotion();
  const [searchTerm, setSearchTerm] = useState("");
  const { data, loading, error } = useQuery(GET_LEADERBOARD, { pollInterval: 300000 });

  const all = useMemo(() => (data?.leaderboard ?? []) as LeaderboardEntry[], [data]);
  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return all;
    return all.filter((p) => p.name.toLowerCase().includes(q) || p.positions.some((pos) => pos.symbol.toLowerCase().includes(q)));
  }, [all, searchTerm]);

  const top3 = all.slice(0, 3);

  return (
    <div className="min-h-screen bg-[var(--ink-0)]">
      <PublicNav />

      <main className="relative overflow-hidden">
        <div className="pointer-events-none absolute left-1/2 top-0 h-[520px] w-[1000px] -translate-x-1/2 bg-[radial-gradient(closest-side,rgba(217,180,90,0.12),transparent)]" />
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-50" />

        <div className="relative mx-auto max-w-6xl px-5 pb-24 pt-14 sm:px-8">
          {/* Encabezado */}
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="mx-auto max-w-2xl text-center"
          >
            <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--brand-hi)]">
              <Trophy className="h-3.5 w-3.5" /> Ranking público
            </p>
            <h1 className="mt-6 text-[38px] font-semibold leading-[1.05] tracking-[-0.035em] text-white sm:text-[56px]">
              Las estrategias que <span className="text-gold">mejor rinden</span>.
            </h1>
            <p className="mt-5 text-[17px] leading-relaxed text-slate-400">
              Portafolios que sus dueños decidieron hacer públicos. Mira qué activos tienen y cómo les va; tu dinero y tus datos nunca se muestran.
            </p>
          </motion.div>

          {/* Podio */}
          {error ? (
            <div className="panel mx-auto mt-14 max-w-lg p-8 text-center">
              <p className="font-medium text-white">No pudimos cargar el ranking</p>
              <p className="mt-2 text-sm text-slate-400">{error.message}</p>
            </div>
          ) : loading && !data ? (
            <div className="mx-auto mt-16 grid max-w-3xl grid-cols-3 items-end gap-4">
              {[40, 56, 32].map((h, i) => (
                <div key={i} className="skeleton" style={{ height: h * 4 }} />
              ))}
            </div>
          ) : (
            top3.length > 0 && (
              <div className="mx-auto mt-16 grid max-w-3xl gap-4 sm:grid-cols-3 sm:items-end">
                {PODIUM.map((slot, i) => {
                  const p = top3[slot.place];
                  if (!p) return <div key={i} className="hidden sm:block" />;
                  return (
                    <motion.div
                      key={p.id}
                      initial={reduce ? false : { opacity: 0, y: 40 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.7, ease: EASE, delay: 0.2 + [0.15, 0, 0.3][i] }}
                      className={cn(slot.place === 0 ? "order-first sm:order-none" : "")}
                    >
                      <Link href={`/share/${p.shareSlug}`} className="group block">
                        <div className="mb-3 flex flex-col items-center text-center">
                          <span className={cn("relative flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br text-sm font-bold text-[var(--ink-0)] shadow-lg", slot.ring)}>
                            {slot.place === 0 && <Crown className="absolute -top-5 h-5 w-5 text-[var(--brand-hi)]" />}
                            {slot.place + 1}
                          </span>
                          <p className="mt-3 max-w-[12rem] truncate text-sm font-semibold text-white group-hover:text-[var(--brand-hi)]">{p.name}</p>
                          <p className={cn("num mt-1 text-xl font-semibold", p.performance >= 0 ? "text-gain" : "text-loss")}>
                            <AnimatedNumber value={p.performance} from={0} format={fmtPct} duration={1.4} />
                          </p>
                        </div>
                        <div
                          className={cn(
                            "relative h-20 overflow-hidden rounded-t-xl border border-b-0 border-white/10 bg-gradient-to-b from-white/[0.06] to-transparent transition-colors group-hover:border-[var(--brand)]/40",
                            slot.h
                          )}
                        >
                          <span className={cn("absolute inset-x-0 top-0 h-px bg-gradient-to-r", slot.ring)} />
                          <span className="absolute inset-x-0 top-3 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500">{slot.label}</span>
                          <div className="absolute inset-x-3 bottom-3 flex flex-wrap justify-center gap-1">
                            {p.positions.slice(0, 3).map((pos) => (
                              <span key={pos.symbol} className="ticker-sym rounded border border-white/10 bg-[var(--ink-0)]/70 px-1.5 py-0.5 text-[10px] text-slate-300">
                                {pos.symbol}
                              </span>
                            ))}
                          </div>
                        </div>
                      </Link>
                    </motion.div>
                  );
                })}
              </div>
            )
          )}

          {/* Lista completa */}
          <GlowCard className="mt-0 overflow-hidden rounded-t-none sm:rounded-t-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-4">
              <h2 className="text-sm font-medium text-slate-300">Todos los portafolios públicos</h2>
              <label className="flex h-9 w-full max-w-xs items-center gap-2 rounded-lg border border-white/10 bg-[var(--ink-0)] px-3 focus-within:border-[var(--brand)]/50">
                <Search className="h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Buscar portafolio o activo"
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  aria-label="Buscar portafolio o activo"
                />
              </label>
            </div>
            {loading && !data ? (
              <div className="space-y-2 p-5">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="skeleton h-12" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="px-5 py-14 text-center text-sm text-slate-500">
                {all.length === 0 ? "Aún no hay portafolios públicos. ¡El tuyo puede ser el primero!" : "Ningún portafolio coincide con tu búsqueda."}
              </div>
            ) : (
              <ol className="divide-y divide-white/[0.05]">
                {filtered.map((p, i) => {
                  const rank = all.indexOf(p) + 1;
                  return (
                    <motion.li
                      key={p.id}
                      initial={reduce ? false : { opacity: 0, x: -12 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.4, ease: EASE, delay: Math.min(i, 8) * 0.04 }}
                    >
                      <Link href={`/share/${p.shareSlug}`} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-white/[0.025]">
                        <span className={cn("num flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold", rank === 1 ? "bg-[var(--brand)] text-[var(--brand-ink)]" : "bg-white/[0.05] text-slate-400")}>
                          {rank}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-white group-hover:text-[var(--brand-hi)]">{p.name}</p>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {p.positions.slice(0, 5).map((pos) => (
                              <span key={pos.symbol} className="ticker-sym rounded border border-white/[0.07] bg-[var(--ink-0)] px-1.5 py-0.5 text-[10px] font-normal text-slate-400">
                                {pos.symbol}
                              </span>
                            ))}
                          </div>
                        </div>
                        <span className={cn("num text-base font-semibold", p.performance >= 0 ? "text-gain" : "text-loss")}>{fmtPct(p.performance)}</span>
                        <span className="hidden items-center gap-1 text-xs font-medium text-slate-400 group-hover:text-white sm:flex">
                          Ver portafolio <ArrowUpRight className="h-3.5 w-3.5" />
                        </span>
                      </Link>
                    </motion.li>
                  );
                })}
              </ol>
            )}
          </GlowCard>

          {/* Llamada a la acción */}
          <div className="relative mt-16 overflow-hidden rounded-2xl border border-[var(--brand)]/25 bg-gradient-to-br from-[var(--brand)]/[0.12] via-[var(--ink-1)] to-[var(--ink-1)] p-8 sm:p-10">
            <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[radial-gradient(closest-side,rgba(243,220,155,0.25),transparent)]" />
            <div className="relative flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">¿Crees que puedes llegar al podio?</h2>
                <p className="mt-2 max-w-lg text-slate-400">Crea tu cuenta, arma una estrategia con dinero de práctica y hazla pública para competir.</p>
              </div>
              <Magnetic>
                <Link href="/register" className="btn-primary group h-12 shrink-0 px-6 text-[15px] shadow-[0_10px_40px_-10px_rgba(217,180,90,0.7)]">
                  Crear mi estrategia
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </Magnetic>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
