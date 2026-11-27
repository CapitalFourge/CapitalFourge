"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { gql, useQuery } from "@apollo/client";
import { ArrowDown, ArrowUp, ChevronRight, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { ASSET_CLASS_COLORS, assetClassOf, formatCompact, formatPct, formatPrice, trendClass } from "@/lib/format";
import { cn } from "@/lib/utils";

const EXPLORER_QUERY = gql`
  query GetExplorerData($category: String) {
    assetsByCategory(category: $category) {
      symbol
      name
      category
      price
      changePercent24h
      volume24h
      marketCap
    }
    portfolios {
      id
      name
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

const SEARCH_SYMBOLS_QUERY = gql`
  query SearchSymbols($query: String!, $limit: Int!) {
    searchSymbols(query: $query, limit: $limit) {
      symbol
      name
      category
      price
      changePercent24h
      volume24h
      marketCap
    }
  }
`;

const CATEGORIES = [
  { id: "ALL", name: "Todos" },
  { id: "STOCKS", name: "Acciones" },
  { id: "CRYPTO", name: "Cripto" },
  { id: "COMMODITIES", name: "Materias primas" },
  { id: "FOREX", name: "Divisas" },
];

interface Asset {
  symbol: string;
  name?: string;
  category: string;
  price?: number | null;
  changePercent24h?: number | null;
  volume24h?: number | null;
  marketCap?: number | null;
}

type SortKey = "symbol" | "price" | "change" | "volume" | "cap";
type SortState = { key: SortKey; dir: "asc" | "desc" };

function SortHeader({ k, label, align = "right", sort, onSort }: { k: SortKey; label: string; align?: "left" | "right"; sort: SortState; onSort: (k: SortKey) => void }) {
  return (
    <th className={align === "right" ? "text-right" : undefined} aria-sort={sort.key === k ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" onClick={() => onSort(k)} className={cn("inline-flex items-center gap-1 uppercase hover:text-slate-200", align === "right" && "flex-row-reverse", sort.key === k && "text-slate-200")}>
        {label}
        {sort.key === k && (sort.dir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
      </button>
    </th>
  );
}

export default function ExplorerPage() {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [sort, setSort] = useState<SortState>({ key: "cap", dir: "desc" });

  const { data, loading, error } = useQuery(EXPLORER_QUERY, {
    variables: { category: selectedCategory === "ALL" ? null : selectedCategory },
    pollInterval: 60000,
  });

  const { data: searchData, loading: searchLoading } = useQuery(SEARCH_SYMBOLS_QUERY, {
    variables: { query: searchTerm, limit: 20 },
    skip: searchTerm.trim().length < 1,
    fetchPolicy: "network-only",
  });

  const held = useMemo(() => {
    const set = new Set<string>();
    (data?.portfolios ?? []).forEach((p: { positions: { symbol: string }[] }) => p.positions.forEach((pos) => set.add(pos.symbol)));
    return set;
  }, [data?.portfolios]);

  const rows = useMemo(() => {
    const base: Asset[] =
      searchTerm.trim() !== ""
        ? ((searchData?.searchSymbols as Asset[] | undefined) ?? [])
        : ((data?.assetsByCategory as Asset[] | undefined) ?? []).filter((a) => a.category && a.category !== "DESCRUBIR");
    const val = (a: Asset): number | string => {
      switch (sort.key) {
        case "symbol":
          return a.symbol;
        case "price":
          return a.price ?? -Infinity;
        case "change":
          return a.changePercent24h ?? -Infinity;
        case "volume":
          return (a.volume24h ?? 0) * (a.price ?? 0);
        case "cap":
          return a.marketCap ?? -Infinity;
      }
    };
    return [...base].sort((a, b) => {
      const va = val(a);
      const vb = val(b);
      const cmp = typeof va === "string" ? va.localeCompare(vb as string) : (va as number) - (vb as number);
      return sort.dir === "asc" ? cmp : -cmp;
    });
  }, [searchTerm, searchData?.searchSymbols, data?.assetsByCategory, sort]);

  const isLoading = (loading && !data) || searchLoading;
  const trimmed = searchTerm.trim();
  const isValidSymbolFormat = trimmed.length >= 1 && /^[A-Z0-9.\-()=^]+$/.test(trimmed.toUpperCase());
  const showSearchNavigation = trimmed.length > 0 && rows.length === 0 && !isLoading;

  const toggleSort = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: key === "symbol" ? "asc" : "desc" }));

  if (error) {
    return (
      <div className="panel border-rose-400/20 p-8">
        <h2 className="text-lg font-semibold text-rose-200">No fue posible cargar los mercados</h2>
        <p className="mt-2 text-sm text-rose-100/70">{error.message}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-[28px]">Mercados</h1>
            <InfoTooltip
              title="Mercados"
              description="Acciones, criptomonedas, materias primas y divisas. Ordena por columna, busca por símbolo y abre el gráfico de cada activo para analizarlo y operar."
            />
          </div>
          <p className="mt-1 text-sm text-slate-400">Cotizaciones con variación de 24 horas. Haz clic en una fila para ver el gráfico y operar.</p>
        </div>
        <label className="flex h-10 w-full max-w-md items-center gap-2 rounded-lg border border-white/10 bg-[var(--ink-1)] px-3 focus-within:border-white/25">
          <Search className="h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Buscar símbolo o nombre (AAPL, BTC-USD, EURUSD=X)"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value.toUpperCase())}
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
            aria-label="Buscar activo"
          />
        </label>
      </header>

      <section className="panel overflow-hidden">
        <div className="panel-header">
          <div className="segmented" role="tablist" aria-label="Categoría">
            {CATEGORIES.map((c) => (
              <button key={c.id} type="button" role="tab" aria-selected={selectedCategory === c.id} data-active={selectedCategory === c.id} onClick={() => setSelectedCategory(c.id)}>
                {c.name}
              </button>
            ))}
          </div>
          <span className="num text-xs text-slate-500">{rows.length} activos</span>
        </div>

        {isLoading ? (
          <div className="space-y-2 p-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="skeleton h-10" />
            ))}
          </div>
        ) : showSearchNavigation ? (
          <div className="flex min-h-[260px] flex-col items-center justify-center p-10 text-center">
            <h2 className="text-lg font-semibold text-white">Sin resultados para “{trimmed}”</h2>
            {isValidSymbolFormat ? (
              <>
                <p className="mt-2 text-sm text-slate-400">Puede que el símbolo exista aunque no esté en el catálogo. ¿Quieres abrir su gráfico?</p>
                <Button asChild className="mt-4 h-9 rounded-lg">
                  <Link href={`/explorer/${encodeURIComponent(trimmed)}`}>Ver gráfico de {trimmed}</Link>
                </Button>
              </>
            ) : (
              <p className="mt-2 max-w-md text-sm text-slate-400">Escribe un símbolo válido (ej: AAPL, ADBE, TSLA, BTC-USD, EURUSD=X).</p>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto scrollbar-subtle">
            <table className="data-table">
              <thead>
                <tr>
                  <SortHeader k="symbol" label="Activo" align="left" sort={sort} onSort={toggleSort} />
                  <SortHeader k="price" label="Precio" sort={sort} onSort={toggleSort} />
                  <SortHeader k="change" label="24h" sort={sort} onSort={toggleSort} />
                  <SortHeader k="volume" label="Volumen 24h" sort={sort} onSort={toggleSort} />
                  <SortHeader k="cap" label="Capitalización" sort={sort} onSort={toggleSort} />
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => (
                  <tr
                    key={a.symbol}
                    className="cursor-pointer"
                    onClick={() => router.push(`/explorer/${encodeURIComponent(a.symbol)}`)}
                  >
                    <td>
                      <Link href={`/explorer/${encodeURIComponent(a.symbol)}`} className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                        <span className="h-6 w-1 rounded-full" style={{ background: ASSET_CLASS_COLORS[assetClassOf(a.symbol)] }} aria-hidden />
                        <span className="min-w-0">
                          <span className="flex items-center gap-2">
                            <span className="ticker-sym text-white">{a.symbol}</span>
                            {held.has(a.symbol) && <span className="chip text-[var(--brand)]">En cartera</span>}
                          </span>
                          <span className="block max-w-[260px] truncate text-[11px] text-slate-500">{a.name || assetClassOf(a.symbol)}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="text-right font-medium text-white">{a.price != null ? formatPrice(a.price) : "—"}</td>
                    <td className="text-right">
                      {a.changePercent24h != null ? (
                        <span className={cn("num inline-block min-w-[72px] rounded-md px-2 py-0.5 text-xs font-semibold", a.changePercent24h >= 0 ? "bg-gain-soft" : "bg-loss-soft", trendClass(a.changePercent24h))}>
                          {formatPct(a.changePercent24h)}
                        </span>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                    <td className="text-right text-slate-300">{a.volume24h != null && a.price != null ? `$${formatCompact(a.volume24h * a.price)}` : "—"}</td>
                    <td className="text-right text-slate-300">{a.marketCap ? `$${formatCompact(a.marketCap)}` : "—"}</td>
                    <td>
                      <ChevronRight className="h-4 w-4 text-slate-600" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
