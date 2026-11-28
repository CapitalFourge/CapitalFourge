"use client";

import { gql, useQuery } from "@apollo/client";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo } from "react";

import { PublicNav } from "@/components/landing/public-nav";
import { GlowCard, Magnetic } from "@/components/landing/fx";
import { ASSET_CLASS_COLORS, assetClassOf, formatDate, formatPct, formatPrice, formatQty, formatUSD, trendClass } from "@/lib/format";
import { useAuth } from "@/lib/auth/AuthContext";
import { useT } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

const GET_SHARED_PORTFOLIO = gql`
  query GetSharedPortfolio($slug: String!) {
    sharedPortfolio(slug: $slug) {
      id
      name
      description
      performance
      isPublic
      positions {
        id
        symbol
        quantity
        averagePurchasePrice
        currentPrice
      }
      transactions {
        id
        symbol
        type
        quantity
        price
        totalAmount
        timestamp
      }
    }
  }
`;

interface SharedPosition {
  symbol: string;
  quantity: number;
  averagePurchasePrice: number;
  currentPrice: number;
}

interface SharedTransaction {
  id: string;
  symbol: string;
  type: string;
  quantity: number;
  price: number;
  totalAmount: number;
  timestamp: string;
}

interface SharedPortfolio {
  id: string;
  name: string;
  description: string;
  performance: number;
  isPublic: boolean;
  positions: SharedPosition[];
  transactions: SharedTransaction[];
}

const TX_TONE: Record<string, string> = { BUY: "text-gain bg-gain-soft", SELL: "text-loss bg-loss-soft" };

export default function SharedPortfolioPage() {
  const t = useT();
  const S = t.share;
  const params = useParams();
  const slug = params.slug as string;
  const { isAuthenticated } = useAuth();

  const { data, loading, error } = useQuery(GET_SHARED_PORTFOLIO, { variables: { slug } });
  const portfolio = data?.sharedPortfolio as SharedPortfolio | undefined;

  const rows = useMemo(() => {
    if (!portfolio?.positions) return [];
    const total = portfolio.positions.reduce((s, p) => s + p.quantity * (p.currentPrice || p.averagePurchasePrice), 0) || 1;
    return portfolio.positions
      .map((p) => {
        const price = p.currentPrice || p.averagePurchasePrice;
        const value = p.quantity * price;
        return { ...p, price, value, weight: (value / total) * 100, pnlPct: p.averagePurchasePrice ? ((price - p.averagePurchasePrice) / p.averagePurchasePrice) * 100 : 0 };
      })
      .sort((a, b) => b.value - a.value);
  }, [portfolio]);
  const totalValue = rows.reduce((s, r) => s + r.value, 0);

  return (
    <div className="min-h-screen bg-[var(--ink-0)]">
      <PublicNav />
      <main className="relative overflow-hidden">
        <div className="pointer-events-none absolute left-1/2 top-0 h-[460px] w-[900px] -translate-x-1/2 bg-[radial-gradient(closest-side,rgba(217,180,90,0.1),transparent)]" />
        <div className="relative mx-auto max-w-6xl px-5 pb-24 pt-10 sm:px-8">
          <Link href="/public-portfolios" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white">
            <ArrowLeft className="h-4 w-4" /> {S.backRanking}
          </Link>

          {loading && !data ? (
            <div className="mt-8 space-y-6" aria-busy="true">
              <div className="skeleton h-12 w-80" />
              <div className="grid gap-3 sm:grid-cols-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="skeleton h-24" />
                ))}
              </div>
              <div className="skeleton h-72" />
            </div>
          ) : error || !portfolio ? (
            <div className="panel mx-auto mt-16 max-w-md p-10 text-center">
              <h1 className="text-xl font-semibold text-white">{S.notFoundTitle}</h1>
              <p className="mt-2 text-sm text-slate-400">{S.notFoundBody}</p>
              <Link href={isAuthenticated ? "/dashboard" : "/"} className="btn-primary mt-6 h-10">
                {S.backHome}
              </Link>
            </div>
          ) : (
            <>
              <header className="mt-6">
                <h1 className="text-[34px] font-semibold leading-tight tracking-[-0.03em] text-white sm:text-[48px]">{portfolio.name}</h1>
                <p className="mt-2 max-w-2xl text-[17px] text-slate-400">{portfolio.description || S.defaultDescription}</p>
              </header>

              <section className="mt-8 grid gap-3 sm:grid-cols-3">
                <GlowCard className="p-5">
                  <p className="text-xs font-medium text-slate-400">{S.netReturn}</p>
                  <p className={cn("num mt-2 text-3xl font-semibold tracking-tight", trendClass(portfolio.performance))}>{formatPct(portfolio.performance)}</p>
                </GlowCard>
                <GlowCard className="p-5">
                  <p className="text-xs font-medium text-slate-400">{S.estValue}</p>
                  <p className="num mt-2 text-3xl font-semibold tracking-tight text-white">{formatUSD(totalValue)}</p>
                </GlowCard>
                <GlowCard className="p-5">
                  <p className="text-xs font-medium text-slate-400">{S.positions}</p>
                  <p className="num mt-2 text-3xl font-semibold tracking-tight text-white">{portfolio.positions.length}</p>
                </GlowCard>
              </section>

              <section className="panel mt-6 overflow-hidden">
                <div className="panel-header">
                  <h2 className="text-sm font-medium text-slate-300">{S.positions}</h2>
                </div>
                {rows.length === 0 ? (
                  <div className="px-5 py-12 text-center text-sm text-slate-500">{S.noPositions}</div>
                ) : (
                  <div className="overflow-x-auto scrollbar-subtle">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>{S.cols.asset}</th>
                          <th className="text-right">{S.cols.qty}</th>
                          <th className="text-right">{S.cols.avg}</th>
                          <th className="text-right">{S.cols.price}</th>
                          <th className="text-right">{S.cols.value}</th>
                          <th className="w-36" />
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((r) => (
                          <tr key={r.symbol}>
                            <td>
                              <div className="flex items-center gap-3">
                                <span className="h-6 w-1 rounded-full" style={{ background: ASSET_CLASS_COLORS[assetClassOf(r.symbol)] }} aria-hidden />
                                <span>
                                  <span className="ticker-sym block text-white">{r.symbol}</span>
                                  <span className="block text-[11px] text-slate-500">{t.common.assetClass[assetClassOf(r.symbol)]}</span>
                                </span>
                              </div>
                            </td>
                            <td className="text-right text-slate-300">{formatQty(r.quantity)}</td>
                            <td className="text-right text-slate-400">{formatPrice(r.averagePurchasePrice)}</td>
                            <td className="text-right text-slate-200">
                              {formatPrice(r.price)} <span className={cn("ml-1 text-[11px]", trendClass(r.pnlPct))}>{formatPct(r.pnlPct)}</span>
                            </td>
                            <td className="text-right font-medium text-white">{formatUSD(r.value)}</td>
                            <td>
                              <div className="flex items-center gap-2">
                                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                                  <div className="h-full rounded-full bg-[var(--brand)]/70" style={{ width: `${Math.min(100, r.weight)}%` }} />
                                </div>
                                <span className="num w-10 text-right text-xs text-slate-400">{r.weight.toFixed(0)}%</span>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="panel mt-6 overflow-hidden">
                <div className="panel-header">
                  <h2 className="text-sm font-medium text-slate-300">{S.activity}</h2>
                </div>
                {portfolio.transactions.length === 0 ? (
                  <div className="px-5 py-10 text-center text-sm text-slate-500">{S.noActivity}</div>
                ) : (
                  <div className="overflow-x-auto scrollbar-subtle">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>{S.cols.date}</th>
                          <th>{S.cols.type}</th>
                          <th>{S.cols.asset}</th>
                          <th className="text-right">{S.cols.qty}</th>
                          <th className="text-right">{S.cols.price}</th>
                          <th className="text-right">{S.cols.total}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...portfolio.transactions]
                          .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                          .slice(0, 12)
                          .map((tx) => {
                            const cash = tx.type === "DEPOSIT" || tx.type === "WITHDRAWAL";
                            return (
                              <tr key={tx.id}>
                                <td className="text-xs text-slate-400">{formatDate(tx.timestamp, { day: "2-digit", month: "short", year: "numeric" })}</td>
                                <td>
                                  <span className={cn("rounded-md px-2 py-1 text-[11px] font-semibold", TX_TONE[tx.type] ?? "text-sky-300 bg-sky-400/10")}>{t.common.tx[tx.type] ?? tx.type}</span>
                                </td>
                                <td className="ticker-sym text-white">{cash ? "USD" : tx.symbol}</td>
                                <td className="text-right text-slate-300">{cash ? "—" : formatQty(tx.quantity)}</td>
                                <td className="text-right text-slate-300">{cash ? "—" : formatPrice(tx.price)}</td>
                                <td className="text-right font-medium text-white">{formatUSD(tx.totalAmount)}</td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {!isAuthenticated && (
                <div className="relative mt-10 overflow-hidden rounded-2xl border border-[var(--brand)]/25 bg-gradient-to-br from-[var(--brand)]/[0.12] via-[var(--ink-1)] to-[var(--ink-1)] p-8">
                  <div className="relative flex flex-col items-start gap-5 md:flex-row md:items-center md:justify-between">
                    <div>
                      <h2 className="text-2xl font-semibold tracking-tight text-white">{S.ctaTitle}</h2>
                      <p className="mt-2 max-w-lg text-slate-400">{S.ctaBody}</p>
                    </div>
                    <Magnetic>
                      <Link href="/register" className="btn-primary group h-12 shrink-0 px-6 text-[15px]">
                        {S.ctaButton}
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </Link>
                    </Magnetic>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
