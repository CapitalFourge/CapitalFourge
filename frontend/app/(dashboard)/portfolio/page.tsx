"use client";

import Link from "next/link";
import { gql, useQuery } from "@apollo/client";
import { motion } from "framer-motion";
import { ArrowUpRight, Globe, Lock, Wallet } from "lucide-react";

import { InfoTooltip } from "@/components/ui/info-tooltip";
import { CreatePortfolioDialog } from "@/components/trading/create-portfolio-dialog";
import { DeletePortfolioButton } from "@/components/trading/delete-portfolio-button";
import { ASSET_CLASS_COLORS, ASSET_CLASS_ORDER, assetClassOf, formatPct, formatSignedUSD, formatUSD, trendClass } from "@/lib/format";
import { cn } from "@/lib/utils";

const PORTFOLIOS_QUERY = gql`
  query GetPortfolios {
    portfolios {
      id
      name
      description
      performance
      isPublic
      shareSlug
      allocatedCash
      lockedCash
      totalAssigned
      totalWithdrawn
      totalValue
      positions {
        id
        symbol
        quantity
        averagePurchasePrice
        currentPrice
      }
    }
  }
`;

interface Position {
  symbol: string;
  quantity: number;
  averagePurchasePrice: number;
  currentPrice?: number;
}

interface Portfolio {
  id: string;
  name: string;
  description?: string | null;
  performance: number;
  isPublic: boolean;
  shareSlug: string;
  allocatedCash?: number;
  lockedCash?: number;
  totalAssigned?: number;
  totalWithdrawn?: number;
  totalValue?: number;
  positions: Position[];
}

function breakdown(p: Portfolio) {
  const byClass = new Map<string, number>();
  for (const pos of p.positions ?? []) {
    const k = assetClassOf(pos.symbol);
    byClass.set(k, (byClass.get(k) ?? 0) + pos.quantity * (pos.currentPrice ?? pos.averagePurchasePrice));
  }
  byClass.set("Efectivo", (p.allocatedCash ?? 0) + (p.lockedCash ?? 0));
  const total = [...byClass.values()].reduce((a, b) => a + b, 0) || 1;
  return ASSET_CLASS_ORDER.filter((k) => (byClass.get(k) ?? 0) > 0).map((k) => ({ key: k, pct: ((byClass.get(k) ?? 0) / total) * 100 }));
}

export default function PortfoliosPage() {
  const { data, loading, error } = useQuery(PORTFOLIOS_QUERY, { fetchPolicy: "cache-and-network" });

  if (loading && !data) {
    return (
      <div className="space-y-6" aria-busy="true">
        <div className="skeleton h-9 w-64" />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-64" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="panel border-rose-400/20 p-8">
        <h2 className="text-lg font-semibold text-rose-200">No fue posible cargar portafolios</h2>
        <p className="mt-2 text-sm text-rose-100/70">{error.message}</p>
      </div>
    );
  }

  const portfolios = (data?.portfolios || []) as Portfolio[];
  const totalValue = portfolios.reduce((s, p) => s + (p.totalValue ?? 0), 0);
  const netContributed = portfolios.reduce((s, p) => s + (p.totalAssigned ?? 0) - (p.totalWithdrawn ?? 0), 0);
  const totalReturn = totalValue - netContributed;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-[28px]">Portafolios</h1>
            <InfoTooltip
              title="Portafolio"
              description="Un portafolio es un conjunto de activos organizados bajo una estrategia. Puede ser privado (solo lo ves tú) o público (aparece en el ranking)."
            />
          </div>
          <p className="mt-1 text-sm text-slate-400">Cada estrategia con su propio efectivo, posiciones y rendimiento.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex divide-x divide-white/10 rounded-lg border border-white/10 bg-[var(--ink-1)]">
            <div className="px-4 py-2">
              <p className="text-[11px] text-slate-500">Valor total</p>
              <p className="num text-sm font-semibold text-white">{formatUSD(totalValue)}</p>
            </div>
            <div className="px-4 py-2">
              <p className="text-[11px] text-slate-500">Resultado vs. aportado</p>
              <p className={cn("num text-sm font-semibold", trendClass(totalReturn))}>{formatSignedUSD(totalReturn)}</p>
            </div>
          </div>
          <CreatePortfolioDialog />
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {portfolios.map((portfolio, index) => {
          const parts = breakdown(portfolio);
          const net = (portfolio.totalAssigned ?? 0) - (portfolio.totalWithdrawn ?? 0);
          const pnl = (portfolio.totalValue ?? 0) - net;
          return (
            <motion.div
              key={portfolio.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
              className="panel group relative flex flex-col transition duration-200 hover:-translate-y-0.5 hover:border-white/20"
            >
              <Link href={`/portfolio/${portfolio.shareSlug}`} className="absolute inset-0 z-0 rounded-xl" aria-label={`Abrir ${portfolio.name}`} />
              <div className="flex items-start justify-between gap-3 p-5 pb-0">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate text-base font-semibold text-white">{portfolio.name || `Estrategia ${portfolio.id.slice(0, 4)}`}</h2>
                    {portfolio.isPublic ? (
                      <span className="chip text-emerald-300">
                        <Globe className="h-3 w-3" /> Público
                      </span>
                    ) : (
                      <span className="chip">
                        <Lock className="h-3 w-3" /> Privado
                      </span>
                    )}
                  </div>
                  <p className="mt-1 line-clamp-2 min-h-[2.5em] text-xs leading-relaxed text-slate-500">{portfolio.description || "Sin descripción"}</p>
                </div>
                <div className="relative z-10 flex items-center gap-1">
                  <DeletePortfolioButton id={portfolio.id} />
                  <ArrowUpRight className="h-4 w-4 text-slate-500 transition group-hover:text-white" />
                </div>
              </div>

              <div className="px-5 pt-4">
                <p className="num text-2xl font-semibold tracking-tight text-white">{formatUSD(portfolio.totalValue ?? 0)}</p>
                <p className={cn("num mt-0.5 text-sm font-medium", trendClass(portfolio.performance))}>
                  {formatPct(portfolio.performance)} <span className="font-normal opacity-80">({formatSignedUSD(pnl)})</span>
                </p>
              </div>

              <div className="mt-auto space-y-3 p-5">
                <div className="flex h-1.5 gap-[2px] overflow-hidden rounded-full" role="img" aria-label="Distribución del portafolio">
                  {parts.map((p) => (
                    <div key={p.key} style={{ width: `${p.pct}%`, background: ASSET_CLASS_COLORS[p.key] }} title={`${p.key} ${p.pct.toFixed(0)}%`} />
                  ))}
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-400">
                  {parts.map((p) => (
                    <span key={p.key} className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-sm" style={{ background: ASSET_CLASS_COLORS[p.key] }} />
                      {p.key} <span className="num text-slate-500">{p.pct.toFixed(0)}%</span>
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2 border-t border-white/[0.06] pt-3 text-xs">
                  <div>
                    <p className="text-slate-500">Posiciones</p>
                    <p className="num mt-0.5 font-medium text-slate-200">{portfolio.positions?.length ?? 0}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Efectivo</p>
                    <p className="num mt-0.5 font-medium text-slate-200">{formatUSD(portfolio.allocatedCash ?? 0, { decimals: 0 })}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Aportado</p>
                    <p className="num mt-0.5 font-medium text-slate-200">{formatUSD(net, { decimals: 0 })}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}

        {portfolios.length === 0 && (
          <div className="panel col-span-full flex min-h-[320px] flex-col items-center justify-center p-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.04] text-slate-300">
              <Wallet className="h-6 w-6" />
            </div>
            <h2 className="mt-5 text-lg font-semibold text-white">Aún no tienes portafolios</h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
              Crea una estrategia, asígnale efectivo desde tu billetera y empieza a comprar activos sin arriesgar dinero real.
            </p>
            <div className="mt-6">
              <CreatePortfolioDialog />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
