"use client";

import { gql, useQuery } from "@apollo/client";
import { History, AlertCircle, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useState } from "react";

import { InfoTooltip } from "@/components/ui/info-tooltip";
import { formatDateTime, formatPrice, formatQty, formatUSD } from "@/lib/format";
import { useT } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

const TRANSACTIONS_QUERY = gql`
  query GetTransactions($startDate: String, $endDate: String, $page: Int, $size: Int) {
    transactions(startDate: $startDate, endDate: $endDate, page: $page, size: $size) {
      content {
        id
        symbol
        type
        quantity
        price
        totalAmount
        timestamp
        balanceTransaction
        portfolioName
      }
      totalElements
      totalPages
      number
    }
  }
`;

const PENDING_LIMIT_ORDERS_QUERY = gql`
  query GetPendingLimitOrders {
    pendingLimitOrders {
      id
      type
      symbol
      targetPrice
      quantity
      status
      createdAt
      expiresAt
    }
  }
`;

interface Transaction {
  id: string;
  symbol: string;
  type: string;
  quantity: number;
  price: number;
  totalAmount: number;
  timestamp: string;
  balanceTransaction?: number;
  portfolioName?: string;
  isPending?: boolean;
}

interface Order {
  id: string;
  type: string;
  symbol: string;
  targetPrice: number;
  quantity: number;
  status: string;
  createdAt: string;
  expiresAt?: string;
}

interface TransactionPage {
  content: Transaction[];
  totalElements: number;
  totalPages: number;
  number: number;
}

interface Portfolio {
  id: string;
  name: string;
  transactions: Transaction[];
}

export default function TransactionsPage() {
  const t = useT();
  const T = t.txPage;
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [page, setPage] = useState(0);
  const [pageSize] = useState(50);

  const { data, loading, error, refetch, variables } = useQuery(TRANSACTIONS_QUERY, {
    variables: {
      startDate: startDate ? `${startDate}T00:00:00` : undefined,
      endDate: endDate ? `${endDate}T23:59:59` : undefined,
      page,
      size: pageSize,
    },
  });
  const { data: ordersData, loading: ordersLoading } = useQuery(PENDING_LIMIT_ORDERS_QUERY);

  const handleFilter = () => {
    setPage(0);
    refetch({
      startDate: startDate ? `${startDate}T00:00:00` : undefined,
      endDate: endDate ? `${endDate}T23:59:59` : undefined,
      page: 0,
      size: pageSize,
    });
  };

  const handleClear = () => {
    setStartDate("");
    setEndDate("");
    setPage(0);
    refetch({
      startDate: undefined,
      endDate: undefined,
      page: 0,
      size: pageSize,
    });
  };

  if ((loading || ordersLoading) && !data) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label={T.loading}>
        <div className="skeleton h-9 w-56" />
        <div className="skeleton h-96" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="panel border-rose-400/20 p-8">
        <h2 className="text-lg font-semibold text-rose-200">{T.loadError}</h2>
        <p className="mt-2 text-sm text-rose-100/70">{error.message}</p>
      </div>
    );
  }

  const txData = data?.transactions;
  const allTransactions = txData?.content || [];
  const totalElements = txData?.totalElements || 0;
  const totalPages = txData?.totalPages || 0;
  const currentPage = txData?.number || 0;

  // Órdenes límite pendientes como "movimientos pendientes" (sin duplicar las PENDING del backend).
  const backendTransactions = allTransactions.filter((tx: Transaction) => tx.type !== "PENDING");
  const pendingOrders =
    ordersData?.pendingLimitOrders
      ?.filter((o: Order) => o.status === "PENDING")
      ?.map((o: Order) => ({
        id: o.id,
        symbol: o.symbol,
        type: o.type === "BUY_LIMIT" ? "BUY_LIMIT" : "SELL_LIMIT",
        quantity: o.quantity,
        price: o.targetPrice,
        totalAmount: o.targetPrice * o.quantity,
        timestamp: o.createdAt,
        portfolioName: T.limitOrder,
        isPending: true,
      })) || [];

  const allItems = [...backendTransactions, ...pendingOrders].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const tone = (type: string) => {
    if (type === "BUY") return "text-gain bg-gain-soft";
    if (type === "SELL") return "text-loss bg-loss-soft";
    if (type === "BUY_LIMIT" || type === "SELL_LIMIT" || type === "PENDING") return "text-amber-200 bg-amber-300/10";
    if (type === "DEPOSIT") return "text-sky-300 bg-sky-400/10";
    if (type === "WITHDRAWAL") return "text-amber-300 bg-amber-300/10";
    return "text-slate-300 bg-white/5";
  };
  const label = (type: string) => t.common.tx[type] ?? T.status[type] ?? t.common.cash;
  const isCash = (type: string) => type === "DEPOSIT" || type === "WITHDRAWAL";
  const dateInput =
    "h-9 rounded-lg border border-white/10 bg-[var(--ink-0)] px-3 text-sm text-white outline-none [color-scheme:dark] focus:border-[var(--brand)]/50";

  return (
    <div className="space-y-6">
      <header>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-[28px]">{T.title}</h1>
          <InfoTooltip title={T.title} description={T.help} />
        </div>
        <p className="mt-1 text-sm text-slate-400">{T.subtitle}</p>
      </header>

      <section className="panel overflow-hidden">
        <div className="panel-header">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-medium text-slate-300">{T.history}</h2>
            <span className="num text-xs text-slate-500">· {T.records(totalElements)}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-xs text-slate-400">
              {T.from}
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={dateInput} />
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-400">
              {T.to}
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={dateInput} />
            </label>
            <button onClick={handleFilter} className="btn-primary h-9 px-3 text-xs">
              {T.filter}
            </button>
            <button onClick={handleClear} className="btn-secondary h-9 px-3 text-xs">
              <X className="h-3 w-3" />
              {T.clear}
            </button>
          </div>
        </div>
        <div className="overflow-x-auto scrollbar-subtle">
          <table className="data-table">
            <thead>
              <tr>
                <th>{T.cols.date}</th>
                <th>{T.cols.type}</th>
                <th>{T.cols.asset}</th>
                <th className="text-right">{T.cols.qty}</th>
                <th className="text-right">{T.cols.price}</th>
                <th className="text-right">{T.cols.total}</th>
                <th>{T.cols.portfolio}</th>
              </tr>
            </thead>
            <tbody>
              {allItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-sm text-slate-500">
                    {T.empty}
                  </td>
                </tr>
              ) : (
                allItems.map((item: Transaction & { isPending?: boolean }) => (
                  <tr key={item.id} className={cn(item.isPending && "bg-amber-300/[0.04]")}>
                    <td className="text-xs text-slate-400">
                      {formatDateTime(item.timestamp, { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </td>
                    <td>
                      <span className={cn("inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold", tone(item.type))}>
                        {label(item.type)}
                        {item.isPending && <AlertCircle className="h-3 w-3" />}
                      </span>
                    </td>
                    <td className="ticker-sym text-white">{isCash(item.type) ? "USD" : item.symbol || "—"}</td>
                    <td className="text-right text-slate-300">{isCash(item.type) || item.quantity == null ? "—" : formatQty(item.quantity)}</td>
                    <td className="text-right text-slate-300">{isCash(item.type) ? "—" : formatPrice(item.price)}</td>
                    <td className="text-right font-medium text-white">{formatUSD(item.totalAmount)}</td>
                    <td className="text-sm text-slate-400">{item.portfolioName}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-white/[0.06] px-5 py-3">
            <span className="text-xs text-slate-400">{T.page(currentPage + 1, totalPages)}</span>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  const newPage = currentPage - 1;
                  setPage(newPage);
                  refetch({ ...variables, page: newPage });
                }}
                disabled={currentPage === 0}
                aria-label={T.prev}
                className="btn-secondary h-8 w-8 px-0 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => {
                  const newPage = currentPage + 1;
                  setPage(newPage);
                  refetch({ ...variables, page: newPage });
                }}
                disabled={currentPage >= totalPages - 1}
                aria-label={T.next}
                className="btn-secondary h-8 w-8 px-0 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
