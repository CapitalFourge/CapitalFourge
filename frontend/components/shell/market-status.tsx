"use client";

import { useSyncExternalStore } from "react";
import { useI18n } from "@/lib/i18n/provider";
import { intlLocale } from "@/lib/i18n/locale";

/** Estado de la bolsa de Nueva York (9:30–16:00 ET, lunes a viernes; sin festivos). */
function nyseStatus(now: Date): { open: boolean; key: "open" | "pre" | "closed" } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const weekday = get("weekday");
  const minutes = Number(get("hour")) * 60 + Number(get("minute"));
  const weekend = weekday === "Sat" || weekday === "Sun";
  if (weekend) return { open: false, key: "closed" };
  if (minutes >= 570 && minutes < 960) return { open: true, key: "open" };
  if (minutes >= 240 && minutes < 570) return { open: false, key: "pre" };
  return { open: false, key: "closed" };
}

// Reloj compartido que avisa cada 30 s; el snapshot cambia por minuto para no re-renderizar de más.
function subscribeClock(onChange: () => void) {
  const t = setInterval(onChange, 30_000);
  return () => clearInterval(t);
}
const clockSnapshot = () => Math.floor(Date.now() / 60_000);

export function MarketStatus() {
  const { t, locale } = useI18n();
  const minute = useSyncExternalStore(subscribeClock, clockSnapshot, () => null);

  if (minute === null) return <div className="h-5 w-40" />;
  const now = new Date(minute * 60_000);
  const s = nyseStatus(now);
  const time = now.toLocaleTimeString(intlLocale(locale), { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="hidden items-center gap-3 text-xs text-slate-400 md:flex">
      <span className="flex items-center gap-2">
        {s.open ? <span className="status-dot-live" /> : <span className="inline-block h-2 w-2 rounded-full bg-slate-600" />}
        {t.shell.market[s.key]}
      </span>
      <span className="h-3 w-px bg-white/10" />
      <span className="flex items-center gap-2">
        <span className="status-dot-live" /> {t.shell.market.crypto}
      </span>
      <span className="h-3 w-px bg-white/10" />
      <span className="num">{time}</span>
    </div>
  );
}
