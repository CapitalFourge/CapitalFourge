"use client";

import Link from "next/link";
import { gql, useQuery } from "@apollo/client";
import { motion } from "framer-motion";
import { ArrowDownToLine, ArrowRight, ArrowUpFromLine, ChevronRight, Plus, ShoppingCart, TrendingDown, Trophy } from "lucide-react";
import { useMemo, useState } from "react";

import { GlobalCashActionDialog } from "@/components/trading/global-cash-action-dialog";
import { TradeDialog } from "@/components/trading/trade-dialog";
import { Button } from "@/components/ui/button";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { EquityChart, buildEquityCurve } from "@/components/charts/EquityChart";
import {
  ASSET_CLASS_COLORS,
  ASSET_CLASS_ORDER,
  assetClassOf,
  formatPct,
  formatPrice,
  formatQty,
  formatSignedUSD,
  formatUSD,
  dayPart,
  formatRelative,
  trendClass,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n/provider";

const DASHBOARD_QUERY = gql`
  query GetDashboardData {
    me {
      id
      username
      cashBalance
      lockedBalance
    }
    portfolios {
      id
      name
      performance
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

const TRANSACTIONS_QUERY = gql`
  query GetTransactions {
    transactions {
      content {
        id
        symbol
        type
        quantity
        price
        totalAmount
        totalValue
        timestamp
        portfolioName
      }
    }
  }
`;

const ASSET_MOVERS_QUERY = gql`
  query GetAssetMovers($sort: String!, $limit: Int!) {
    assetMovers(sort: $sort, limit: $limit) {
      topGainers {
        symbol
        name
        price
        changePercent
        changeValue
        volume
      }
      topLosers {
        symbol
        name
        price
        changePercent
        changeValue
        volume
      }
      mostTraded {
        symbol
        name
        price
        changePercent
        changeValue
        volume
      }
    }
  }
`;

interface Position {
  id?: string;
  symbol: string;
  quantity: number;
  averagePurchasePrice: number;
  currentPrice?: number;
}

interface Portfolio {
  id: string;
  name: string;
  performance: number;
  shareSlug: string;
  allocatedCash?: number;
  lockedCash?: number;
  totalAssigned?: number;
  totalWithdrawn?: number;
  totalValue?: number;
  positions: Position[];
}

interface Transaction {
  id: string;
  symbol: string;
  type: string;
  quantity: number;
  price: number;
  totalAmount?: number;
  totalValue: number;
  timestamp: string;
  portfolioName?: string | null;
}

interface Mover {
  symbol: string;
  name?: string;
  price: number;
  changePercent: number;
  changeValue: number;
  volume: number;
}

interface LeaderboardEntry {
  id: string;
  name: string;
  performance: number;
  shareSlug: string;
  positions: { symbol: string }[];
}

const fadeUp = {
  hidden: { opacity: 0, y: 8 },
  show: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.04, duration: 0.3, ease: [0.22, 1, 0.36, 1] } }),
};

const TX_TONE: Record<string, string> = {
  BUY: "text-gain bg-gain-soft",
  SELL: "text-loss bg-loss-soft",
  DEPOSIT: "text-sky-300 bg-sky-400/10",
  WITHDRAWAL: "text-amber-300 bg-amber-300/10",
};

export default function DashboardPage() {
  const { t, locale } = useI18n();
  const d = t.dash;
  const [moversTab, setMoversTab] = useState<"gain" | "loss" | "active">("gain");

  const { data, error, loading } = useQuery(DASHBOARD_QUERY, { pollInterval: 60000, fetchPolicy: "cache-and-network" });
  const { data: txData } = useQuery(TRANSACTIONS_QUERY, { fetchPolicy: "cache-and-network" });
  const { data: moversData, loading: moversLoading } = useQuery(ASSET_MOVERS_QUERY, {
    variables: { sort: "volatile", limit: 20 },
    pollInterval: 60000,
    fetchPolicy: "cache-and-network",
  });

  const portfolios = useMemo(() => (data?.portfolios as Portfolio[] | undefined) ?? [], [data?.portfolios]);
  const leaderboard = useMemo(() => (data?.leaderboard as LeaderboardEntry[] | undefined) ?? [], [data?.leaderboard]);
  const transactions = useMemo(() => (txData?.transactions?.content as Transaction[] | undefined) ?? [], [txData?.transactions?.content]);

  const cash = data?.me?.cashBalance ?? 0;
  const locked = data?.me?.lockedBalance ?? 0;

  const totals = useMemo(() => {
    let positionsValue = 0;
    let cost = 0;
    let portfolioCash = 0;
    let portfolioLocked = 0;
    for (const p of portfolios) {
      portfolioCash += p.allocatedCash ?? 0;
      portfolioLocked += p.lockedCash ?? 0;
      for (const pos of p.positions ?? []) {
        const price = pos.currentPrice ?? pos.averagePurchasePrice;
        positionsValue += pos.quantity * price;
        cost += pos.quantity * pos.averagePurchasePrice;
      }
    }
    const portfoliosValue = positionsValue + portfolioCash + portfolioLocked;
    return {
      positionsValue,
      cost,
      portfolioCash,
      portfolioLocked,
      portfoliosValue,
      unrealized: positionsValue - cost,
      unrealizedPct: cost > 0 ? ((positionsValue - cost) / cost) * 100 : 0,
      netWorth: cash + locked + portfoliosValue,
    };
  }, [portfolios, cash, locked]);

  // Posiciones agregadas por símbolo en todos los portafolios.
  const holdings = useMemo(() => {
    const map = new Map<string, { symbol: string; quantity: number; cost: number; price: number; portfolios: Set<string> }>();
    for (const p of portfolios) {
      for (const pos of p.positions ?? []) {
        const price = pos.currentPrice ?? pos.averagePurchasePrice;
        const row = map.get(pos.symbol) ?? { symbol: pos.symbol, quantity: 0, cost: 0, price, portfolios: new Set<string>() };
        row.quantity += pos.quantity;
        row.cost += pos.quantity * pos.averagePurchasePrice;
        row.price = price;
        row.portfolios.add(p.name);
        map.set(pos.symbol, row);
      }
    }
    return [...map.values()]
      .map((h) => ({ ...h, value: h.quantity * h.price, pnl: h.quantity * h.price - h.cost, pnlPct: h.cost > 0 ? ((h.quantity * h.price - h.cost) / h.cost) * 100 : 0 }))
      .sort((a, b) => b.value - a.value);
  }, [portfolios]);

  const allocation = useMemo(() => {
    const byClass = new Map<string, number>();
    for (const h of holdings) {
      const k = assetClassOf(h.symbol);
      byClass.set(k, (byClass.get(k) ?? 0) + h.value);
    }
    byClass.set("Efectivo", cash + totals.portfolioCash + totals.portfolioLocked + locked);
    const total = [...byClass.values()].reduce((a, b) => a + b, 0) || 1;
    return ASSET_CLASS_ORDER.filter((k) => (byClass.get(k) ?? 0) > 0).map((k) => ({
      key: k,
      value: byClass.get(k) ?? 0,
      pct: ((byClass.get(k) ?? 0) / total) * 100,
      color: ASSET_CLASS_COLORS[k],
    }));
  }, [holdings, cash, locked, totals.portfolioCash, totals.portfolioLocked]);

  const equityPoints = useMemo(() => buildEquityCurve(transactions, totals.portfoliosValue), [transactions, totals.portfoliosValue]);

  const movers = useMemo(() => {
    const m = moversData?.assetMovers;
    if (!m) return [] as Mover[];
    if (moversTab === "gain") return (m.topGainers as Mover[]).slice(0, 6);
    if (moversTab === "loss") return (m.topLosers as Mover[]).slice(0, 6);
    return (m.mostTraded as Mover[]).slice(0, 6);
  }, [moversData, moversTab]);

  const portfolioPositions = useMemo(() => {
    const map = new Map<string, Position[]>();
    portfolios.forEach((p) => map.set(p.id, p.positions ?? []));
    return map;
  }, [portfolios]);

  if (error) {
    return (
      <div className="panel border-rose-400/20 p-8">
        <h2 className="text-lg font-semibold text-rose-200">{d.loadError}</h2>
        <p className="mt-2 text-sm text-rose-100/70">{error.message}</p>
      </div>
    );
  }

  if (loading && !data) {
    return (
      <div className="space-y-6" aria-busy="true">
        <div className="skeleton h-9 w-72" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-[104px]" />
          ))}
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-3">
          <div className="skeleton h-[380px] xl:col-span-2" />
          <div className="skeleton h-[380px]" />
        </div>
      </div>
    );
  }

  const kpis = [
    {
      label: d.netWorth,
      value: formatUSD(totals.netWorth),
      sub: d.netWorthSub(portfolios.length),
      help: d.netWorthHelp,
    },
    {
      label: d.unrealized,
      value: formatSignedUSD(totals.unrealized),
      valueClass: trendClass(totals.unrealized),
      sub: d.unrealizedSub(formatPct(totals.unrealizedPct), formatUSD(totals.cost, { decimals: 0 })),
      help: d.unrealizedHelp,
    },
    {
      label: d.positionsValue,
      value: formatUSD(totals.positionsValue),
      sub: d.positionsSub(holdings.length),
      help: d.positionsHelp,
    },
    {
      label: d.cashAvailable,
      value: formatUSD(cash),
      sub:
        totals.portfolioLocked + locked > 0
          ? d.cashSubOrders(formatUSD(totals.portfolioCash, { decimals: 0 }), formatUSD(totals.portfolioLocked + locked, { decimals: 0 }))
          : d.cashSub(formatUSD(totals.portfolioCash, { decimals: 0 })),
      help: d.cashHelp,
    },
  ];

  const username = data?.me?.username;

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <motion.header initial="hidden" animate="show" custom={0} variants={fadeUp} className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm text-slate-400">
            {new Date().toLocaleDateString(locale === "es" ? "es-CO" : "en-US", { weekday: "long", day: "numeric", month: "long" })}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-[28px]">
            {t.common.greeting[dayPart()]}
            {username ? `, ${username}` : ""}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <GlobalCashActionDialog initialType="deposit">
            <Button variant="secondary" className="h-9 gap-2 rounded-lg border border-white/10 bg-[var(--ink-2)] text-slate-200 hover:bg-[var(--ink-3)]">
              <ArrowDownToLine className="h-4 w-4" /> {d.topup}
            </Button>
          </GlobalCashActionDialog>
          <GlobalCashActionDialog initialType="withdraw">
            <Button variant="secondary" className="h-9 gap-2 rounded-lg border border-white/10 bg-[var(--ink-2)] text-slate-200 hover:bg-[var(--ink-3)]">
              <ArrowUpFromLine className="h-4 w-4" /> {d.withdraw}
            </Button>
          </GlobalCashActionDialog>
          {portfolios.length > 0 ? (
            <>
              <TradeDialog portfolios={portfolios} defaultType="sell" portfolioPositions={portfolioPositions}>
                <Button variant="secondary" className="h-9 gap-2 rounded-lg border border-white/10 bg-[var(--ink-2)] text-slate-200 hover:bg-[var(--ink-3)]">
                  <TrendingDown className="h-4 w-4" /> {d.sell}
                </Button>
              </TradeDialog>
              <TradeDialog portfolios={portfolios} defaultType="buy" portfolioPositions={portfolioPositions}>
                <Button className="h-9 gap-2 rounded-lg font-semibold">
                  <ShoppingCart className="h-4 w-4" /> {d.trade}
                </Button>
              </TradeDialog>
            </>
          ) : (
            <Button asChild className="h-9 gap-2 rounded-lg font-semibold">
              <Link href="/portfolio">
                <Plus className="h-4 w-4" /> {d.createPortfolio}
              </Link>
            </Button>
          )}
        </div>
      </motion.header>

      {/* KPIs */}
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label={d.kpiAria}>
        {kpis.map((k, i) => (
          <motion.div key={k.label} initial="hidden" animate="show" custom={i + 1} variants={fadeUp} className="panel px-4 py-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-400">{k.label}</p>
              <InfoTooltip title={k.label} description={k.help} />
            </div>
            <p className={cn("num mt-2 text-[22px] font-semibold tracking-tight text-white", k.valueClass)}>{k.value}</p>
            <p className="num mt-1 truncate text-xs text-slate-500">{k.sub}</p>
          </motion.div>
        ))}
      </section>

      {/* Curva + distribución */}
      <section className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-3">
        <motion.div initial="hidden" animate="show" custom={5} variants={fadeUp} className="panel xl:col-span-2">
          <EquityChart
            title={d.equityTitle}
            subtitle={d.equitySub}
            points={equityPoints}
            className="h-[380px]"
          />
        </motion.div>

        <motion.div initial="hidden" animate="show" custom={6} variants={fadeUp} className="panel flex flex-col">
          <div className="panel-header">
            <h2 className="text-sm font-medium text-slate-300">{d.distribution}</h2>
            <span className="num text-xs text-slate-500">{formatUSD(totals.netWorth, { decimals: 0 })}</span>
          </div>
          <div className="flex flex-1 flex-col gap-5 p-5">
            {/* Barra segmentada: parte-todo de un vistazo, ≤ 6 segmentos con 2px de separación */}
            <div className="flex h-3 w-full gap-[2px] overflow-hidden rounded-full" role="img" aria-label={d.distributionAria}>
              {allocation.map((a) => (
                <div key={a.key} style={{ width: `${a.pct}%`, background: a.color }} className="h-full first:rounded-l-full last:rounded-r-full" title={`${t.common.assetClass[a.key]}: ${a.pct.toFixed(1)}%`} />
              ))}
            </div>
            <ul className="space-y-3">
              {allocation.map((a) => (
                <li key={a.key} className="flex items-center gap-3 text-sm">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: a.color }} aria-hidden />
                  <span className="text-slate-300">{t.common.assetClass[a.key]}</span>
                  <span className="num ml-auto text-slate-400">{formatUSD(a.value, { decimals: 0 })}</span>
                  <span className="num w-14 text-right font-medium text-white">{a.pct.toFixed(1)}%</span>
                </li>
              ))}
            </ul>
            <div className="mt-auto rounded-lg border border-white/[0.06] bg-[var(--ink-2)] p-3 text-xs leading-relaxed text-slate-400">
              {(() => {
                const top = holdings[0];
                const topPct = top ? (top.value / (totals.netWorth || 1)) * 100 : 0;
                if (!top) return d.distEmpty;
                if (topPct > 25)
                  return (
                    <>
                      <span className="font-medium text-amber-200">{d.concentrationHigh}</span> {d.concentrationBody(top.symbol, topPct.toFixed(1), formatUSD(top.value * 0.2, { decimals: 0 }))}
                    </>
                  );
                return (
                  <>
                    <span className="font-medium text-emerald-200">{d.diversified}</span> {d.diversifiedBody(top.symbol, topPct.toFixed(1))}
                  </>
                );
              })()}
            </div>
          </div>
        </motion.div>
      </section>

      {/* Posiciones + ranking */}
      <section className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-3">
        <motion.div initial="hidden" animate="show" custom={7} variants={fadeUp} className="panel overflow-hidden xl:col-span-2">
          <div className="panel-header">
            <div>
              <h2 className="text-sm font-medium text-slate-300">{d.topPositions}</h2>
              <p className="text-xs text-slate-500">{d.topPositionsSub}</p>
            </div>
            <Link href="/portfolio" className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-white">
              {d.viewPortfolios} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {holdings.length === 0 ? (
            <div className="px-5 py-12 text-center text-sm text-slate-500">{d.noPositions}</div>
          ) : (
            <div className="overflow-x-auto scrollbar-subtle">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{d.cols.asset}</th>
                    <th className="text-right">{d.cols.qty}</th>
                    <th className="text-right">{d.cols.avg}</th>
                    <th className="text-right">{d.cols.price}</th>
                    <th className="text-right">{d.cols.value}</th>
                    <th className="text-right">{d.cols.gain}</th>
                    <th className="w-32">{d.cols.weight}</th>
                  </tr>
                </thead>
                <tbody>
                  {holdings.slice(0, 8).map((h) => {
                    const weight = (h.value / (totals.positionsValue || 1)) * 100;
                    return (
                      <tr key={h.symbol}>
                        <td>
                          <Link href={`/explorer/${encodeURIComponent(h.symbol)}`} className="group flex items-center gap-3">
                            <span className="h-6 w-1 rounded-full" style={{ background: ASSET_CLASS_COLORS[assetClassOf(h.symbol)] }} aria-hidden />
                            <span>
                              <span className="ticker-sym block text-white group-hover:text-[var(--brand)]">{h.symbol}</span>
                              <span className="block text-[11px] text-slate-500">{[...h.portfolios].join(" · ")}</span>
                            </span>
                          </Link>
                        </td>
                        <td className="text-right text-slate-300">{formatQty(h.quantity)}</td>
                        <td className="text-right text-slate-400">{formatPrice(h.cost / h.quantity)}</td>
                        <td className="text-right text-slate-200">{formatPrice(h.price)}</td>
                        <td className="text-right font-medium text-white">{formatUSD(h.value)}</td>
                        <td className={cn("text-right", trendClass(h.pnl))}>
                          <span className="block font-medium">{formatPct(h.pnlPct)}</span>
                          <span className="block text-[11px] opacity-80">{formatSignedUSD(h.pnl)}</span>
                        </td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                              <div className="h-full rounded-full bg-slate-400/70" style={{ width: `${Math.min(100, weight)}%` }} />
                            </div>
                            <span className="num w-10 text-right text-xs text-slate-400">{weight.toFixed(0)}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>

        <motion.div initial="hidden" animate="show" custom={8} variants={fadeUp} className="panel flex flex-col overflow-hidden">
          <div className="panel-header">
            <h2 className="flex items-center gap-2 text-sm font-medium text-slate-300">
              <Trophy className="h-4 w-4 text-amber-300" /> {d.publicRanking}
            </h2>
            <Link href="/leaderboard" className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-white">
              {t.common.seeAll} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {leaderboard.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-5 py-10 text-center text-sm text-slate-500">
              {d.noPublic}
            </div>
          ) : (
            <ol className="divide-y divide-white/[0.05]">
              {leaderboard.slice(0, 6).map((entry, index) => {
                const mine = portfolios.some((p) => p.id === entry.id);
                return (
                  <li key={entry.id}>
                    <Link href={`/share/${entry.shareSlug}`} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-white/[0.025]">
                      <span
                        className={cn(
                          "num flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-semibold",
                          index === 0 ? "bg-amber-300/15 text-amber-200" : index === 1 ? "bg-slate-300/10 text-slate-200" : index === 2 ? "bg-orange-400/10 text-orange-300" : "bg-white/[0.04] text-slate-500"
                        )}
                      >
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-2 truncate text-sm font-medium text-white">
                          <span className="truncate">{entry.name}</span>
                          {mine && <span className="chip text-[var(--brand)]">{t.common.yours}</span>}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">{entry.positions?.slice(0, 3).map((p) => p.symbol).join(" · ")}</p>
                      </div>
                      <span className={cn("num text-sm font-medium", trendClass(entry.performance))}>{formatPct(entry.performance)}</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          )}
        </motion.div>
      </section>

      {/* Mercado + actividad */}
      <section className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-2">
        <motion.div initial="hidden" animate="show" custom={9} variants={fadeUp} className="panel overflow-hidden">
          <div className="panel-header">
            <h2 className="text-sm font-medium text-slate-300">{d.marketMoves}</h2>
            <div className="segmented" role="tablist" aria-label={d.moveType}>
              {[
                { id: "gain", label: d.tabs.gain },
                { id: "loss", label: d.tabs.loss },
                { id: "active", label: d.tabs.active },
              ].map((t) => (
                <button key={t.id} type="button" role="tab" aria-selected={moversTab === t.id} data-active={moversTab === t.id} onClick={() => setMoversTab(t.id as typeof moversTab)}>
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          {moversLoading && !moversData ? (
            <div className="space-y-2 p-5">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="skeleton h-9" />
              ))}
            </div>
          ) : movers.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-slate-500">{d.noMarketData}</div>
          ) : (
            <ul className="divide-y divide-white/[0.05]">
              {movers.map((m) => (
                <li key={m.symbol}>
                  <Link href={`/explorer/${encodeURIComponent(m.symbol)}`} className="flex items-center gap-4 px-5 py-2.5 transition-colors hover:bg-white/[0.025]">
                    <div className="min-w-0 flex-1">
                      <p className="ticker-sym text-white">{m.symbol}</p>
                      <p className="truncate text-[11px] text-slate-500">{m.name || d.monitored}</p>
                    </div>
                    <span className="num text-sm text-slate-200">{formatPrice(m.price)}</span>
                    <span className={cn("num w-20 rounded-md px-2 py-1 text-right text-xs font-semibold", m.changePercent >= 0 ? "bg-gain-soft text-gain" : "bg-loss-soft text-loss")}>
                      {formatPct(m.changePercent)}
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-600" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </motion.div>

        <motion.div initial="hidden" animate="show" custom={10} variants={fadeUp} className="panel overflow-hidden">
          <div className="panel-header">
            <h2 className="text-sm font-medium text-slate-300">{d.recentActivity}</h2>
            <Link href="/transactions" className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-white">
              {d.fullHistory} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {transactions.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-slate-500">{d.noActivity}</div>
          ) : (
            <ul className="divide-y divide-white/[0.05]">
              {transactions.slice(0, 7).map((tx) => {
                const meta = { label: t.common.tx[tx.type] ?? tx.type, tone: TX_TONE[tx.type] ?? "text-slate-300 bg-white/5" };
                const amount = tx.totalAmount ?? tx.quantity * tx.price;
                const isCash = tx.type === "DEPOSIT" || tx.type === "WITHDRAWAL";
                return (
                  <li key={tx.id} className="flex items-center gap-3 px-5 py-2.5">
                    <span className={cn("w-[84px] shrink-0 rounded-md px-2 py-1 text-center text-[11px] font-semibold", meta.tone)}>{meta.label}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-slate-200">
                        {isCash ? (
                          t.common.cash
                        ) : (
                          <>
                            <span className="ticker-sym text-white">{tx.symbol}</span>{" "}
                            <span className="num text-slate-400">
                              {formatQty(tx.quantity)} × {formatPrice(tx.price)}
                            </span>
                          </>
                        )}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">{tx.portfolioName ?? ""}</p>
                    </div>
                    <div className="text-right">
                      <p className="num text-sm font-medium text-white">{formatUSD(amount)}</p>
                      <p className="text-[11px] text-slate-500">{formatRelative(tx.timestamp)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </motion.div>
      </section>

      {/* Portafolios */}
      {portfolios.length > 0 && (
        <section aria-label={d.yourPortfolios}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-medium text-slate-300">{d.yourPortfolios}</h2>
            <Link href="/portfolio" className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-white">
              {d.manage} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {portfolios.map((p) => (
              <Link
                key={p.id}
                href={`/portfolio/${p.shareSlug}`}
                className="panel group block p-4 transition duration-200 hover:-translate-y-0.5 hover:border-white/20"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-white">{p.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{d.positionsCount(p.positions?.length ?? 0)}</p>
                  </div>
                  <span className={cn("num rounded-md px-2 py-0.5 text-xs font-semibold", p.performance >= 0 ? "bg-gain-soft text-gain" : "bg-loss-soft text-loss")}>
                    {formatPct(p.performance)}
                  </span>
                </div>
                <p className="num mt-4 text-xl font-semibold tracking-tight text-white">{formatUSD(p.totalValue ?? 0)}</p>
                <p className="num mt-0.5 text-xs text-slate-500">{d.inCash(formatUSD(p.allocatedCash ?? 0))}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
