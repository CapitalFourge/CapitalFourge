"use client";

// Cinta de cotizaciones: los activos más negociados con su variación del día.
// Se pausa al pasar el ratón y respeta prefers-reduced-motion (vía globals.css).

import Link from "next/link";
import { gql, useQuery } from "@apollo/client";

import { formatPct, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";

const TICKER_QUERY = gql`
  query GetTickerTape($sort: String!, $limit: Int!) {
    assetMovers(sort: $sort, limit: $limit) {
      mostTraded {
        symbol
        price
        changePercent
      }
      topGainers {
        symbol
        price
        changePercent
      }
      topLosers {
        symbol
        price
        changePercent
      }
    }
  }
`;

type Quote = { symbol: string; price: number; changePercent: number };

export function TickerTape() {
  const t = useT();
  const { data } = useQuery(TICKER_QUERY, {
    variables: { sort: "volatile", limit: 12 },
    pollInterval: 30_000,
    fetchPolicy: "cache-and-network",
  });

  const movers = data?.assetMovers;
  const seen = new Set<string>();
  const quotes: Quote[] = [...(movers?.mostTraded ?? []), ...(movers?.topGainers ?? []), ...(movers?.topLosers ?? [])].filter((q: Quote) => {
    if (seen.has(q.symbol)) return false;
    seen.add(q.symbol);
    return true;
  });

  if (quotes.length === 0) {
    return <div className="h-9 border-b border-white/[0.06]" aria-hidden />;
  }

  // Duplicamos la lista para que el bucle sea continuo.
  const loop = [...quotes, ...quotes];

  return (
    <div className="ticker-wrap relative h-9 overflow-hidden border-b border-white/[0.06]" aria-label={t.shell.tickerLabel}>
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-[var(--ink-0)] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-[var(--ink-0)] to-transparent" />
      <div className="ticker-track flex h-full w-max items-center">
        {loop.map((q, i) => (
          <Link
            key={`${q.symbol}-${i}`}
            href={`/explorer/${encodeURIComponent(q.symbol)}`}
            className="flex items-center gap-2 px-4 text-xs transition-colors hover:bg-white/[0.03]"
            tabIndex={i >= quotes.length ? -1 : 0}
            aria-hidden={i >= quotes.length}
          >
            <span className="ticker-sym text-slate-200">{q.symbol}</span>
            <span className="num text-slate-400">{formatPrice(q.price)}</span>
            <span className={cn("num font-medium", q.changePercent >= 0 ? "text-gain" : "text-loss")}>
              {q.changePercent >= 0 ? "▲" : "▼"} {formatPct(q.changePercent, false)}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
