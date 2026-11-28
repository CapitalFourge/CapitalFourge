"use client";

// Curva de valor en el tiempo: una sola serie, área tenue, línea de 2px,
// rejilla recesiva y tooltip con crosshair (pautas de la skill dataviz).

import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { formatDate, formatDateTime, formatPct, formatUSD } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";

export interface EquityPoint {
  t: number; // epoch ms
  value: number;
  /** aporte (+) o retiro (−) de efectivo ocurrido en este punto; no es rendimiento */
  flow?: number;
}

const RANGES = [
  { id: "1M", label: "1M", days: 30 },
  { id: "3M", label: "3M", days: 90 },
  { id: "6M", label: "6M", days: 180 },
  { id: "ALL", label: "Todo", days: Infinity },
] as const;

type RangeId = (typeof RANGES)[number]["id"];

const dateFmt = { format: (d: Date) => formatDate(d, { day: "2-digit", month: "short" }) };
const fullFmt = { format: (d: Date) => formatDateTime(d, { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) };

export function EquityChart({
  points,
  className,
  emptyLabel,
  title,
  subtitle,
}: {
  points: EquityPoint[];
  className?: string;
  emptyLabel?: string;
  title?: string;
  subtitle?: string;
}) {
  const t = useT();
  const [range, setRange] = useState<RangeId>("ALL");
  // Instante de referencia fijado al montar (la regla de pureza no permite Date.now() en render).
  const [now] = useState(() => Date.now());

  const data = useMemo(() => {
    const sorted = [...points].sort((a, b) => a.t - b.t);
    const days = RANGES.find((r) => r.id === range)!.days;
    if (!Number.isFinite(days) || sorted.length === 0) return sorted;
    const cutoff = now - days * 86_400_000;
    const inside = sorted.filter((p) => p.t >= cutoff);
    // Punto de arranque al inicio del rango con el último valor conocido antes de él.
    const before = [...sorted].reverse().find((p) => p.t < cutoff);
    return before ? [{ t: cutoff, value: before.value }, ...inside] : inside;
  }, [points, range, now]);

  const first = data[0]?.value ?? 0;
  const last = data[data.length - 1]?.value ?? 0;
  // Rendimiento del rango = cambio de valor menos aportes netos (los depósitos no son ganancia).
  const flows = data.slice(1).reduce((sum, p) => sum + (p.flow ?? 0), 0);
  const delta = last - first - flows;
  const base = first + Math.max(0, flows);
  const deltaPct = base > 0 ? (delta / base) * 100 : 0;
  const up = delta >= 0;
  const stroke = up ? "var(--gain)" : "var(--loss)";

  const min = Math.min(...data.map((d) => d.value));
  const max = Math.max(...data.map((d) => d.value));
  const pad = (max - min) * 0.12 || Math.max(1, max * 0.05);

  return (
    <div className={cn("flex flex-col", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-4">
        <div>
          {title && <h2 className="text-sm font-medium text-slate-300">{title}</h2>}
          <div className="mt-1 flex items-baseline gap-3">
            <span className="num text-2xl font-semibold tracking-tight text-white">{formatUSD(last)}</span>
            {data.length > 1 && (
              <span className={cn("num text-sm font-medium", up ? "text-gain" : "text-loss")}>
                {delta >= 0 ? "+" : "−"}
                {formatUSD(Math.abs(delta))} ({formatPct(deltaPct)})
                <span className="ml-1 font-normal text-slate-500">{t.equity.periodReturn}</span>
              </span>
            )}
          </div>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
        <div className="segmented" role="tablist" aria-label={t.equity.rangeLabel}>
          {RANGES.map((r) => (
            <button key={r.id} type="button" role="tab" aria-selected={range === r.id} data-active={range === r.id} onClick={() => setRange(r.id)}>
              {t.equity.ranges[r.id]}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 px-2 pb-3 pt-2">
        {data.length < 2 ? (
          <div className="flex h-full min-h-[220px] items-center justify-center text-sm text-slate-500">{emptyLabel ?? t.equity.empty}</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
              <defs>
                <linearGradient id="equityFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={stroke} stopOpacity={0.22} />
                  <stop offset="100%" stopColor={stroke} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(148,163,184,0.08)" vertical={false} />
              <XAxis
                dataKey="t"
                type="number"
                scale="time"
                domain={["dataMin", "dataMax"]}
                tickFormatter={(t) => dateFmt.format(new Date(t))}
                tick={{ fill: "#6b7a8f", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                minTickGap={40}
              />
              <YAxis
                orientation="right"
                domain={[min - pad, max + pad]}
                tickFormatter={(v) => formatUSD(v, { decimals: 0 })}
                tick={{ fill: "#6b7a8f", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={78}
              />
              <Tooltip
                cursor={{ stroke: "rgba(148,163,184,0.35)", strokeDasharray: "3 3" }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const p = payload[0].payload as EquityPoint;
                  return (
                    <div className="rounded-lg border border-white/10 bg-[var(--ink-2)] px-3 py-2 text-xs shadow-xl">
                      <p className="text-slate-400">{fullFmt.format(new Date(p.t))}</p>
                      <p className="num mt-1 text-sm font-semibold text-white">{formatUSD(p.value)}</p>
                      {p.flow ? (
                        <p className="num text-sky-300">
                          {p.flow > 0 ? t.equity.deposit : t.equity.withdrawal}{" "}
                          {formatUSD(Math.abs(p.flow))}
                        </p>
                      ) : null}
                    </div>
                  );
                }}
              />
              <Area
                type="linear"
                dataKey="value"
                stroke={stroke}
                strokeWidth={2}
                fill="url(#equityFill)"
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--ink-1)", fill: stroke }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

/**
 * Reconstruye la curva de valor a partir de transacciones con `totalValue`
 * (valor del portafolio tras cada operación). Con varios portafolios suma el
 * último valor conocido de cada uno en cada instante. Termina en el valor actual.
 */
export function buildEquityCurve(
  transactions: { timestamp: string; totalValue: number; portfolioName?: string | null; type?: string; totalAmount?: number | null; quantity?: number; price?: number }[],
  currentValue: number
): EquityPoint[] {
  const sorted = [...transactions]
    .filter((t) => Number.isFinite(t.totalValue))
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  const latest = new Map<string, number>();
  const points: EquityPoint[] = [];
  for (const tx of sorted) {
    latest.set(tx.portfolioName ?? "_", tx.totalValue);
    let sum = 0;
    latest.forEach((v) => (sum += v));
    const amount = tx.totalAmount ?? (tx.quantity ?? 0) * (tx.price ?? 0);
    const flow = tx.type === "DEPOSIT" ? amount : tx.type === "WITHDRAWAL" ? -amount : 0;
    points.push({ t: new Date(tx.timestamp).getTime(), value: sum, flow });
  }
  if (currentValue > 0) points.push({ t: Date.now(), value: currentValue });
  return points;
}
