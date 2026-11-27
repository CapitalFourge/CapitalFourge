"use client";

import Link from "next/link";
import { gql, useMutation, useQuery } from "@apollo/client";
import { ArrowDownToLine, ArrowLeft, ArrowUpFromLine, Copy, Globe, ListOrdered, Lock, ShoppingCart } from "lucide-react";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { CashActionDialog } from "@/components/trading/cash-action-dialog";
import { OrdersDialog } from "@/components/trading/orders-dialog";
import { PositionActionDialog } from "@/components/trading/position-action-dialog";
import { TradeDialog } from "@/components/trading/trade-dialog";
import { Button } from "@/components/ui/button";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { EquityChart, buildEquityCurve } from "@/components/charts/EquityChart";
import {
  ASSET_CLASS_COLORS,
  assetClassOf,
  formatPct,
  formatPrice,
  formatQty,
  formatSignedUSD,
  formatUSD,
  trendClass,
} from "@/lib/format";
import { cn } from "@/lib/utils";

const PORTFOLIO_DETAIL_QUERY = gql`
  query GetPortfolioDetail($slug: String!) {
    me {
      id
      username
      cashBalance
      lockedBalance
    }
    portfolioBySlug(slug: $slug) {
      id
      name
      description
      performance
      isPublic
      shareSlug
      userId
      allocatedCash
      lockedCash
      totalAssigned
      totalWithdrawn
      totalValue
      positions {
        id
        symbol
        quantity
        currentPrice
        averagePurchasePrice
      }
      transactions {
        id
        symbol
        type
        quantity
        price
        totalAmount
        timestamp
        totalValue
      }
    }
  }
`;

const TOGGLE_VISIBILITY = gql`
  mutation ToggleVisibility($portfolioId: ID!, $isPublic: Boolean!) {
    toggleVisibility(portfolioId: $portfolioId, isPublic: $isPublic) {
      id
      isPublic
      shareSlug
    }
  }
`;

interface Position {
  symbol: string;
  quantity: number;
  currentPrice: number;
  averagePurchasePrice: number;
}

interface Transaction {
  id: string;
  symbol: string;
  type: string;
  quantity: number;
  price: number;
  totalAmount: number;
  timestamp: string;
  totalValue: number;
}

interface Portfolio {
  id: string;
  name: string;
  description?: string;
  performance: number;
  isPublic: boolean;
  shareSlug?: string;
  userId: string;
  allocatedCash?: number;
  lockedCash?: number;
  totalAssigned?: number;
  totalWithdrawn?: number;
  totalValue?: number;
  positions: Position[];
  transactions: Transaction[];
}

const TX_META: Record<string, { label: string; tone: string }> = {
  BUY: { label: "Compra", tone: "text-gain bg-gain-soft" },
  SELL: { label: "Venta", tone: "text-loss bg-loss-soft" },
  DEPOSIT: { label: "Asignación", tone: "text-sky-300 bg-sky-400/10" },
  WITHDRAWAL: { label: "Retiro", tone: "text-amber-300 bg-amber-300/10" },
};

const btnSecondary = "h-9 gap-2 rounded-lg border border-white/10 bg-[var(--ink-2)] text-slate-200 hover:bg-[var(--ink-3)]";

export default function PortfolioDetailPage() {
  const { slug } = useParams();
  const [ordersDialogOpen, setOrdersDialogOpen] = useState(false);
  const [selectedPosition, setSelectedPosition] = useState<Position | null>(null);
  const [positionActionDialogOpen, setPositionActionDialogOpen] = useState(false);

  const portfolioSlug = Array.isArray(slug) ? slug[0] : slug;
  const { data, loading, error } = useQuery(PORTFOLIO_DETAIL_QUERY, {
    variables: { slug: portfolioSlug },
    fetchPolicy: "cache-and-network",
    pollInterval: 60000,
  });

  const [toggleVisibility, { loading: toggling }] = useMutation(TOGGLE_VISIBILITY, {
    refetchQueries: ["GetPortfolioDetail", "GetPortfolios", "GetDashboardData"],
    awaitRefetchQueries: true,
  });

  const portfolio = data?.portfolioBySlug as Portfolio | undefined;

  const rows = useMemo(() => {
    if (!portfolio) return [];
    const total = portfolio.positions.reduce((s, p) => s + p.quantity * (p.currentPrice || p.averagePurchasePrice), 0) || 1;
    return portfolio.positions
      .map((p) => {
        const price = p.currentPrice || p.averagePurchasePrice;
        const value = p.quantity * price;
        const cost = p.quantity * p.averagePurchasePrice;
        return { ...p, price, value, cost, pnl: value - cost, pnlPct: cost > 0 ? ((value - cost) / cost) * 100 : 0, weight: (value / total) * 100 };
      })
      .sort((a, b) => b.value - a.value);
  }, [portfolio]);

  const equity = useMemo(
    () => (portfolio ? buildEquityCurve(portfolio.transactions, portfolio.totalValue ?? 0) : []),
    [portfolio]
  );

  if (loading && !data) {
    return (
      <div className="space-y-6" aria-busy="true">
        <div className="skeleton h-9 w-72" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-[104px]" />
          ))}
        </div>
        <div className="skeleton h-[360px]" />
      </div>
    );
  }

  if (error || !portfolio) {
    return (
      <div className="panel border-rose-400/20 p-8">
        <h2 className="text-lg font-semibold text-rose-200">No fue posible cargar el portafolio</h2>
        <p className="mt-2 text-sm text-rose-100/70">{error?.message || "El portafolio no existe o no tienes permisos para verlo."}</p>
        <Link href="/portfolio" className="mt-4 inline-flex items-center gap-1 text-sm text-slate-300 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Volver a portafolios
        </Link>
      </div>
    );
  }

  const isOwner = data?.me?.id === portfolio.userId;
  // allocatedCash ya excluye lo reservado: al crear una orden límite el backend mueve
  // el importe de allocatedCash a lockedCash (PortfolioService). totalValue = posiciones + ambos.
  const availableCash = portfolio.allocatedCash ?? 0;
  const lockedCash = portfolio.lockedCash ?? 0;
  const totalValue = portfolio.totalValue ?? 0;
  const positionsValue = rows.reduce((s, r) => s + r.value, 0);
  const netContributed = (portfolio.totalAssigned ?? 0) - (portfolio.totalWithdrawn ?? 0);
  const result = totalValue - netContributed;
  const unrealized = rows.reduce((s, r) => s + r.pnl, 0);
  const cashPct = totalValue > 0 ? ((availableCash + lockedCash) / totalValue) * 100 : 0;
  const top = rows[0];
  const best = [...rows].sort((a, b) => b.pnlPct - a.pnlPct)[0];
  const worst = [...rows].sort((a, b) => a.pnlPct - b.pnlPct)[0];
  const transactions = [...portfolio.transactions].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const copyLink = async () => {
    const url = `${window.location.origin}/share/${portfolio.shareSlug}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Enlace copiado al portapapeles");
    } catch {
      toast.message("Copia este enlace", { description: url });
    }
  };

  const onToggle = async () => {
    try {
      await toggleVisibility({ variables: { portfolioId: portfolio.id, isPublic: !portfolio.isPublic } });
      toast.success(portfolio.isPublic ? "El portafolio ahora es privado" : "El portafolio ahora es público y aparece en el ranking");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo cambiar la visibilidad");
    }
  };

  const kpis = [
    { label: "Valor total", value: formatUSD(totalValue), sub: `Aportado neto ${formatUSD(netContributed, { decimals: 0 })}` },
    {
      label: "Resultado",
      value: formatSignedUSD(result),
      valueClass: trendClass(result),
      sub: `${formatPct(portfolio.performance)} sobre lo aportado`,
      help: "Valor total menos (asignado − retirado). Incluye ganancias realizadas y no realizadas.",
    },
    {
      label: "Efectivo disponible",
      value: formatUSD(availableCash),
      sub: lockedCash > 0 ? `${formatUSD(lockedCash)} reservado en órdenes` : `${cashPct.toFixed(1)}% del portafolio`,
      help: "Efectivo libre para comprar. Lo reservado está bloqueado por órdenes límite pendientes.",
    },
    {
      label: "Valor en activos",
      value: formatUSD(positionsValue),
      sub: `${formatSignedUSD(unrealized)} no realizado`,
      subClass: trendClass(unrealized),
    },
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 2xl:flex-row 2xl:items-end 2xl:justify-between">
        <div className="min-w-0">
          <Link href="/portfolio" className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-300">
            <ArrowLeft className="h-3.5 w-3.5" /> Portafolios
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-[28px]">{portfolio.name}</h1>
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
          <p className="mt-1 max-w-2xl text-sm text-slate-400">{portfolio.description || "Sin descripción"}</p>
        </div>

        {isOwner && (
          <div className="flex flex-wrap items-center gap-2">
            <CashActionDialog portfolioId={portfolio.id} initialType="deposit">
              <Button variant="secondary" className={btnSecondary}>
                <ArrowDownToLine className="h-4 w-4" /> Asignar fondos
              </Button>
            </CashActionDialog>
            <CashActionDialog portfolioId={portfolio.id} initialType="withdraw">
              <Button variant="secondary" className={btnSecondary}>
                <ArrowUpFromLine className="h-4 w-4" /> Retirar
              </Button>
            </CashActionDialog>
            <Button variant="secondary" onClick={() => setOrdersDialogOpen(true)} className={btnSecondary}>
              <ListOrdered className="h-4 w-4" /> Órdenes
            </Button>
            <Button variant="secondary" onClick={onToggle} disabled={toggling} className={btnSecondary}>
              {portfolio.isPublic ? <Lock className="h-4 w-4" /> : <Globe className="h-4 w-4" />}
              {portfolio.isPublic ? "Hacer privado" : "Hacer público"}
            </Button>
            {portfolio.isPublic && (
              <Button variant="secondary" onClick={copyLink} className={btnSecondary} aria-label="Copiar enlace público">
                <Copy className="h-4 w-4" />
              </Button>
            )}
            <TradeDialog portfolios={[portfolio]} defaultType="buy">
              <Button className="h-9 gap-2 rounded-lg font-semibold">
                <ShoppingCart className="h-4 w-4" /> Operar
              </Button>
            </TradeDialog>
          </div>
        )}
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Indicadores del portafolio">
        {kpis.map((k) => (
          <div key={k.label} className="panel px-4 py-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-400">{k.label}</p>
              {k.help && <InfoTooltip title={k.label} description={k.help} />}
            </div>
            <p className={cn("num mt-2 text-[22px] font-semibold tracking-tight text-white", k.valueClass)}>{k.value}</p>
            <p className={cn("num mt-1 truncate text-xs text-slate-500", k.subClass)}>{k.sub}</p>
          </div>
        ))}
      </section>

      <section className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-3">
        <div className="panel xl:col-span-2">
          <EquityChart title="Evolución del valor" subtitle="Valor tras cada operación y al precio actual" points={equity} className="h-[360px]" />
        </div>
        <div className="panel flex flex-col">
          <div className="panel-header">
            <h2 className="text-sm font-medium text-slate-300">Lectura del portafolio</h2>
          </div>
          <dl className="divide-y divide-white/[0.05] text-sm">
            <div className="flex items-center justify-between px-5 py-3">
              <dt className="text-slate-400">Posiciones abiertas</dt>
              <dd className="num font-medium text-white">{rows.length}</dd>
            </div>
            <div className="flex items-center justify-between px-5 py-3">
              <dt className="text-slate-400">Mayor posición</dt>
              <dd className="num font-medium text-white">{top ? `${top.symbol} · ${top.weight.toFixed(1)}%` : "—"}</dd>
            </div>
            <div className="flex items-center justify-between px-5 py-3">
              <dt className="text-slate-400">Mejor activo</dt>
              <dd className={cn("num font-medium", trendClass(best?.pnlPct))}>{best ? `${best.symbol} ${formatPct(best.pnlPct)}` : "—"}</dd>
            </div>
            <div className="flex items-center justify-between px-5 py-3">
              <dt className="text-slate-400">Peor activo</dt>
              <dd className={cn("num font-medium", trendClass(worst?.pnlPct))}>{worst ? `${worst.symbol} ${formatPct(worst.pnlPct)}` : "—"}</dd>
            </div>
            <div className="flex items-center justify-between px-5 py-3">
              <dt className="text-slate-400">Efectivo sin invertir</dt>
              <dd className="num font-medium text-white">{cashPct.toFixed(1)}%</dd>
            </div>
          </dl>
          <p className="mt-auto border-t border-white/[0.06] px-5 py-4 text-xs leading-relaxed text-slate-400">
            {rows.length === 0
              ? "Asigna fondos y compra tu primer activo para empezar a medir este portafolio."
              : top && top.weight > 40
                ? `${top.symbol} concentra ${top.weight.toFixed(0)}% de las posiciones. Repartir el riesgo entre más activos reduce el impacto de una mala noticia.`
                : cashPct > 50
                  ? "Más de la mitad del portafolio está en efectivo: el rendimiento dependerá poco del mercado."
                  : "La exposición está repartida entre varios activos."}
          </p>
        </div>
      </section>

      <section className="panel overflow-hidden">
        <div className="panel-header">
          <div>
            <h2 className="text-sm font-medium text-slate-300">Posiciones</h2>
            <p className="text-xs text-slate-500">{isOwner ? "Haz clic en una fila para comprar más o vender" : "Composición actual"}</p>
          </div>
        </div>
        {rows.length === 0 ? (
          <div className="px-5 py-12 text-center text-sm text-slate-500">No hay posiciones abiertas en este portafolio.</div>
        ) : (
          <div className="overflow-x-auto scrollbar-subtle">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Activo</th>
                  <th className="text-right">Cantidad</th>
                  <th className="text-right">Precio medio</th>
                  <th className="text-right">Precio actual</th>
                  <th className="text-right">Valor</th>
                  <th className="text-right">Ganancia</th>
                  <th className="w-36">Peso</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr
                    key={r.symbol}
                    className={cn(isOwner && "cursor-pointer")}
                    onClick={() => {
                      if (!isOwner) return;
                      setSelectedPosition(r);
                      setPositionActionDialogOpen(true);
                    }}
                    tabIndex={isOwner ? 0 : undefined}
                    onKeyDown={(e) => {
                      if (isOwner && (e.key === "Enter" || e.key === " ")) {
                        e.preventDefault();
                        setSelectedPosition(r);
                        setPositionActionDialogOpen(true);
                      }
                    }}
                  >
                    <td>
                      <div className="flex items-center gap-3">
                        <span className="h-6 w-1 rounded-full" style={{ background: ASSET_CLASS_COLORS[assetClassOf(r.symbol)] }} aria-hidden />
                        <span>
                          <Link href={`/explorer/${encodeURIComponent(r.symbol)}`} onClick={(e) => e.stopPropagation()} className="ticker-sym block text-white hover:text-[var(--brand)]">
                            {r.symbol}
                          </Link>
                          <span className="block text-[11px] text-slate-500">{assetClassOf(r.symbol)}</span>
                        </span>
                      </div>
                    </td>
                    <td className="text-right text-slate-300">{formatQty(r.quantity)}</td>
                    <td className="text-right text-slate-400">{formatPrice(r.averagePurchasePrice)}</td>
                    <td className="text-right text-slate-200">{formatPrice(r.price)}</td>
                    <td className="text-right font-medium text-white">{formatUSD(r.value)}</td>
                    <td className={cn("text-right", trendClass(r.pnl))}>
                      <span className="block font-medium">{formatPct(r.pnlPct)}</span>
                      <span className="block text-[11px] opacity-80">{formatSignedUSD(r.pnl)}</span>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                          <div className="h-full rounded-full bg-slate-400/70" style={{ width: `${Math.min(100, r.weight)}%` }} />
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

      <section className="panel overflow-hidden">
        <div className="panel-header">
          <h2 className="text-sm font-medium text-slate-300">Últimos movimientos</h2>
          <Link href="/transactions" className="text-xs font-medium text-slate-400 hover:text-white">
            Ver historial completo
          </Link>
        </div>
        {transactions.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-500">Sin movimientos todavía.</div>
        ) : (
          <div className="overflow-x-auto scrollbar-subtle">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Operación</th>
                  <th>Activo</th>
                  <th className="text-right">Cantidad</th>
                  <th className="text-right">Precio</th>
                  <th className="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {transactions.slice(0, 8).map((t) => {
                  const meta = TX_META[t.type] ?? { label: t.type, tone: "text-slate-300 bg-white/5" };
                  const isCash = t.type === "DEPOSIT" || t.type === "WITHDRAWAL";
                  return (
                    <tr key={t.id}>
                      <td className="text-xs text-slate-400">
                        {new Date(t.timestamp).toLocaleString("es-CO", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </td>
                      <td>
                        <span className={cn("rounded-md px-2 py-1 text-[11px] font-semibold", meta.tone)}>{meta.label}</span>
                      </td>
                      <td className="ticker-sym text-white">{isCash ? "USD" : t.symbol}</td>
                      <td className="text-right text-slate-300">{isCash ? "—" : formatQty(t.quantity)}</td>
                      <td className="text-right text-slate-300">{isCash ? "—" : formatPrice(t.price)}</td>
                      <td className="text-right font-medium text-white">{formatUSD(t.totalAmount)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <OrdersDialog portfolioId={portfolio.id} open={ordersDialogOpen} onOpenChange={setOrdersDialogOpen} />

      <PositionActionDialog
        position={selectedPosition}
        portfolio={portfolio}
        allPortfolios={[portfolio]}
        open={positionActionDialogOpen}
        onOpenChange={setPositionActionDialogOpen}
      />
    </div>
  );
}
