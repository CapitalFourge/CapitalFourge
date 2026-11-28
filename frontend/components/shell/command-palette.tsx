"use client";

// Paleta de comandos (Ctrl/⌘ + K): buscar activos, saltar entre pantallas y abrir portafolios
// sin tocar el ratón. Usa la misma query `searchSymbols` del explorador.

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { gql, useQuery } from "@apollo/client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Compass, CornerDownLeft, History, LayoutDashboard, Loader2, Search, Settings, Trophy, Wallet } from "lucide-react";

import { cn } from "@/lib/utils";
import { assetClassOf } from "@/lib/format";
import { useT } from "@/lib/i18n/provider";

const SEARCH = gql`
  query CommandSearchSymbols($query: String!, $limit: Int!) {
    searchSymbols(query: $query, limit: $limit) {
      symbol
      name
      category
    }
  }
`;

const MY_PORTFOLIOS = gql`
  query CommandPortfolios {
    portfolios {
      id
      name
      shareSlug
    }
  }
`;

type Item = {
  id: string;
  group: "Activos" | "Portafolios" | "Ir a";
  label: string;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
};

const PAGES: Item[] = [
  { id: "p-dashboard", group: "Ir a", label: "Resumen", href: "/dashboard", icon: LayoutDashboard },
  { id: "p-portfolios", group: "Ir a", label: "Portafolios", href: "/portfolio", icon: Wallet },
  { id: "p-markets", group: "Ir a", label: "Mercados", href: "/explorer", icon: Compass },
  { id: "p-transactions", group: "Ir a", label: "Movimientos", href: "/transactions", icon: History },
  { id: "p-ranking", group: "Ir a", label: "Ranking", href: "/leaderboard", icon: Trophy },
  { id: "p-settings", group: "Ir a", label: "Configuración", href: "/settings", icon: Settings },
];

const PAGE_KEYS = { dashboard: 1, portfolios: 1, markets: 1, transactions: 1, ranking: 1, settings: 1 };

export function useCommandPaletteHotkey(setOpen: (fn: (o: boolean) => boolean) => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);
}

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const t = useT();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 180);
    return () => clearTimeout(t);
  }, [query]);

  const { data: searchData, loading } = useQuery(SEARCH, {
    variables: { query: debounced, limit: 6 },
    skip: !open || debounced.length < 1,
    fetchPolicy: "cache-first",
  });
  const { data: portData } = useQuery(MY_PORTFOLIOS, { skip: !open, fetchPolicy: "cache-first" });

  const items = useMemo<Item[]>(() => {
    const q = query.trim().toLowerCase();
    const assets: Item[] = (searchData?.searchSymbols ?? []).map((a: { symbol: string; name?: string }) => ({
      id: `a-${a.symbol}`,
      group: "Activos" as const,
      label: a.symbol,
      hint: `${a.name ?? ""} · ${t.common.assetClass[assetClassOf(a.symbol)]}`,
      href: `/explorer/${encodeURIComponent(a.symbol)}`,
      icon: Search,
    }));
    const portfolios: Item[] = (portData?.portfolios ?? [])
      .filter((p: { name: string }) => !q || p.name.toLowerCase().includes(q))
      .slice(0, 5)
      .map((p: { id: string; name: string; shareSlug: string }) => ({
        id: `pf-${p.id}`,
        group: "Portafolios" as const,
        label: p.name,
        href: `/portfolio/${p.shareSlug}`,
        icon: Wallet,
      }));
    const pages = PAGES.map((p) => ({ ...p, label: t.nav[p.id.replace("p-", "") as keyof typeof PAGE_KEYS] ?? p.label })).filter((p) => !q || p.label.toLowerCase().includes(q));
    return [...(q ? assets : []), ...portfolios, ...pages];
  }, [query, searchData, portData, t]);


  const go = useCallback(
    (item: Item | undefined) => {
      if (!item) return;
      onOpenChange(false);
      setQuery("");
      router.push(item.href);
    },
    [onOpenChange, router]
  );

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(items.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(items[active]);
    }
  };

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  let lastGroup = "";

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px]" />
        <DialogPrimitive.Content
          className="fixed left-1/2 top-[12vh] z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-xl border border-white/10 bg-[var(--ink-1)] shadow-[0_24px_80px_rgba(0,0,0,0.6)]"
          onKeyDown={onKeyDown}
        >
          <DialogPrimitive.Title className="sr-only">{t.palette.title}</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">{t.palette.description}</DialogPrimitive.Description>
          <div className="flex items-center gap-3 border-b border-white/10 px-4">
            {loading ? <Loader2 className="h-4 w-4 animate-spin text-slate-500" /> : <Search className="h-4 w-4 text-slate-500" />}
            <input
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              placeholder={t.palette.placeholder}
              className="h-12 flex-1 bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
              aria-label={t.palette.search}
            />
            <span className="kbd">Esc</span>
          </div>
          <div ref={listRef} className="max-h-[360px] overflow-y-auto p-2 scrollbar-subtle" role="listbox">
            {items.length === 0 && (
              <p className="px-3 py-8 text-center text-sm text-slate-500">
                {debounced ? t.palette.noResults(debounced) : t.palette.typeToSearch}
              </p>
            )}
            {items.map((item, i) => {
              const header = item.group !== lastGroup ? item.group : null;
              lastGroup = item.group;
              const Icon = item.icon;
              return (
                <div key={item.id}>
                  {header && <p className="px-3 pb-1 pt-3 text-[11px] font-medium uppercase tracking-[0.12em] text-slate-500">{t.palette.groups[header] ?? header}</p>}
                  <button
                    type="button"
                    data-index={i}
                    role="option"
                    aria-selected={i === active}
                    onMouseMove={() => setActive(i)}
                    onClick={() => go(item)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors",
                      i === active ? "bg-white/[0.06] text-white" : "text-slate-300"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0 text-slate-500" />
                    <span className={cn("font-medium", item.group === "Activos" && "ticker-sym text-[13px]")}>{item.label}</span>
                    {item.hint && <span className="truncate text-xs text-slate-500">{item.hint}</span>}
                    <span className="ml-auto">
                      {i === active ? <CornerDownLeft className="h-3.5 w-3.5 text-slate-500" /> : <ArrowRight className="h-3.5 w-3.5 text-transparent" />}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-4 border-t border-white/10 px-4 py-2 text-[11px] text-slate-500">
            <span className="flex items-center gap-1"><span className="kbd">↑</span><span className="kbd">↓</span> {t.palette.navigate}</span>
            <span className="flex items-center gap-1"><span className="kbd">↵</span> {t.palette.open}</span>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
