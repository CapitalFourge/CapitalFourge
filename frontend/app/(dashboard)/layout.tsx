"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { gql, useQuery } from "@apollo/client";
import {
  Compass,
  FlaskConical,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Trophy,
  Wallet,
  X,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";
import { Logo } from "@/components/brand/logo";
import { ByFourge } from "@/components/brand/by-fourge";
import { WelcomeDialog } from "@/components/ui/welcome-dialog";
import { useClientValue, useIsClient } from "@/lib/use-client";
import { useAuth } from "@/lib/auth/AuthContext";
import { HealthGate } from "@/components/health/HealthGate";
import { CommandPalette, useCommandPaletteHotkey } from "@/components/shell/command-palette";
import { TickerTape } from "@/components/shell/ticker-tape";
import { MarketStatus } from "@/components/shell/market-status";
import { exitDemo, isDemoMode, loadMocks } from "@/lib/mocks/flags";

type NavKey = "dashboard" | "portfolios" | "markets" | "transactions" | "ranking" | "settings" | "admin";
type NavItem = { href: string; key: NavKey; icon: React.ComponentType<{ className?: string }> };
type GroupKey = "invest" | "community" | "account";

const NAV_GROUPS: { title: GroupKey; items: NavItem[] }[] = [
  {
    title: "invest",
    items: [
      { href: "/dashboard", key: "dashboard", icon: LayoutDashboard },
      { href: "/portfolio", key: "portfolios", icon: Wallet },
      { href: "/explorer", key: "markets", icon: Compass },
      // { href: "/strategies", label: "Estrategias", icon: BarChart3 }, // PAUSADO - separar a workers Python
      { href: "/transactions", key: "transactions", icon: History },
    ],
  },
  {
    title: "community",
    items: [{ href: "/leaderboard", key: "ranking", icon: Trophy }],
  },
  {
    title: "account",
    items: [{ href: "/settings", key: "settings", icon: Settings }],
  },
];

const ADMIN_ITEM: NavItem = { href: "/admin", key: "admin", icon: ShieldCheck };

const ME_QUERY = gql`
  query GetMeForWelcome {
    me {
      id
      role
      showWelcome
    }
  }
`;

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Brand({ compact = false }: { compact?: boolean }) {
  const t = useT();
  return (
    <Link href="/dashboard" className="flex items-center" aria-label={t.nav.homePanel}>
      <span className="flex flex-col items-start gap-1.5">
        <Logo size={compact ? "sm" : "md"} />
        {!compact && <ByFourge variant="symbol" size={11} className="pl-0.5" />}
      </span>
    </Link>
  );
}

function SideNav({ items, pathname, onNavigate }: { items: { title: GroupKey; items: NavItem[] }[]; pathname: string; onNavigate?: () => void }) {
  const t = useT();
  return (
    <nav className="flex-1 space-y-6" aria-label={t.nav.mainNav}>
      {items.map((group) => (
        <div key={group.title}>
          <p className="px-3 pb-2 text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">{t.nav.groups[group.title]}</p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                      active ? "bg-white/[0.06] text-white" : "text-slate-400 hover:bg-white/[0.03] hover:text-slate-100"
                    )}
                  >
                    {active && <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-[var(--brand)]" />}
                    <Icon className={cn("h-4 w-4", active ? "text-[var(--brand)]" : "text-slate-500 group-hover:text-slate-300")} />
                    <span className="font-medium">{t.nav[item.key]}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function DemoCard() {
  const t = useT();
  const [confirming, setConfirming] = useState(false);
  return (
    <div className="rounded-lg border border-amber-300/20 bg-amber-300/[0.06] p-3">
      <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
        <FlaskConical className="h-3.5 w-3.5" />
        {t.shell.demoMode}
      </div>
      <p className="mt-1 text-[11px] leading-relaxed text-amber-100/70">{t.shell.demoBody}</p>
      {confirming ? (
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            onClick={() => {
              loadMocks().then((m) => {
                m.resetDemo();
                window.location.reload();
              });
            }}
            className="flex-1 rounded-md bg-amber-300 px-2 py-1 text-[11px] font-semibold text-amber-950"
          >
            {t.shell.demoResetConfirm}
          </button>
          <button type="button" onClick={() => setConfirming(false)} className="rounded-md px-2 py-1 text-[11px] text-amber-100/80 hover:bg-white/5">
            {t.common.cancel}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-200 hover:text-amber-100"
        >
          <RotateCcw className="h-3 w-3" /> {t.shell.demoReset}
        </button>
      )}
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const t = useT();
  const pathname = usePathname();
  const router = useRouter();
  const { data, loading, error } = useQuery(ME_QUERY, {
    fetchPolicy: "cache-and-network",
    ssr: false,
  });
  const { user, isAuthenticated, loading: authLoading, logout: authLogout } = useAuth();
  const [paletteOpen, setPaletteOpen] = useState(false);
  // El menú móvil queda "abierto" solo para la ruta en la que se abrió: navegar lo cierra.
  const [mobileNavPath, setMobileNavPath] = useState<string | null>(null);
  const mobileNavOpen = mobileNavPath === pathname;
  const setMobileNavOpen = (open: boolean) => setMobileNavPath(open ? pathname : null);
  const mounted = useIsClient();
  const demo = useClientValue(isDemoMode, false);
  useCommandPaletteHotkey(setPaletteOpen);

  // Durante SSR la query no corre (ssr:false): renderizamos la misma estructura sin el ítem Admin.
  const isSSR = typeof window === "undefined";
  const isAdmin = !isSSR && data?.me?.role === "ADMIN";

  const groups = isAdmin
    ? NAV_GROUPS.map((g) => (g.title === "account" ? { ...g, items: [...g.items, ADMIN_ITEM] } : g))
    : NAV_GROUPS;

  const handleLogout = () => {
    authLogout();
    if (demo && process.env.NEXT_PUBLIC_USE_MOCKS !== "true") {
      // Salir del demo exige recargar para que Apollo vuelva a apuntar al backend real.
      exitDemo();
      window.location.assign("/login");
      return;
    }
    router.push("/");
  };

  const isAuthError =
    !!error &&
    ((error.networkError &&
      typeof error.networkError === "object" &&
      "statusCode" in error.networkError &&
      (error.networkError as { statusCode?: number }).statusCode === 401) ||
      error.message?.includes("Unauthorized") ||
      error.message?.includes("401"));
  // Esperamos a que AuthContext termine de validar el token antes de decidir (antes se
  // redirigía al login en cada recarga porque `isAuthenticated` es false mientras valida).
  const mustLeave = !authLoading && (!isAuthenticated || isAuthError);

  useEffect(() => {
    if (!mustLeave) return;
    if (isAuthError) authLogout();
    router.replace("/login");
  }, [mustLeave, isAuthError, authLogout, router]);

  if (mustLeave) return null;

  // `user` viene de localStorage: solo lo pintamos tras montar para no romper la hidratación.
  const username = mounted ? (user?.username ?? "") : "";
  const initials = username.slice(0, 2).toUpperCase() || "CF";

  const sidebarFooter = (
    <div className="space-y-3 border-t border-white/[0.06] pt-4">
      {demo && <DemoCard />}
      <div className="flex items-center gap-3 rounded-lg px-2 py-1.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-300/30 to-sky-400/20 text-[11px] font-semibold text-white ring-1 ring-white/10">
          {initials}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-white">{username || t.nav.yourAccount}</p>
          <p className="truncate text-[11px] text-slate-500">{mounted ? (user?.email ?? "") : ""}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="rounded-md p-1.5 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-300"
          aria-label={t.nav.logout}
          title={t.nav.logout}
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  );

  return (
    <HealthGate>
      <div className="min-h-screen bg-dashboard">
        {/* Sidebar escritorio */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-white/[0.06] bg-[var(--ink-1)]/95 px-3 py-5 backdrop-blur lg:flex">
          <div className="px-2 pb-6">
            <Brand />
          </div>
          <SideNav items={groups} pathname={pathname} />
          {sidebarFooter}
        </aside>

        {/* Drawer móvil */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={t.nav.mainNav}>
            <button className="absolute inset-0 bg-black/60" aria-label={t.nav.closeMenu} onClick={() => setMobileNavOpen(false)} />
            <div className="absolute inset-y-0 left-0 flex w-[min(280px,85vw)] flex-col border-r border-white/10 bg-[var(--ink-1)] px-3 py-5">
              <div className="flex items-center justify-between px-2 pb-6">
                <Brand compact />
                <button onClick={() => setMobileNavOpen(false)} className="rounded-md p-1.5 text-slate-400 hover:bg-white/5" aria-label={t.nav.closeMenu}>
                  <X className="h-5 w-5" />
                </button>
              </div>
              <SideNav items={groups} pathname={pathname} onNavigate={() => setMobileNavOpen(false)} />
              {sidebarFooter}
            </div>
          </div>
        )}

        <div className="lg:pl-[248px]">
          {/* Barra superior */}
          <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-[var(--ink-0)]/85 backdrop-blur-xl" style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}>
            <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
              <button
                onClick={() => setMobileNavOpen(true)}
                className="rounded-md p-1.5 text-slate-300 hover:bg-white/5 lg:hidden"
                aria-label={t.nav.openMenu}
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="lg:hidden">
                <Brand compact />
              </div>
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="ml-auto flex h-9 w-full max-w-md items-center gap-2 rounded-lg border border-white/10 bg-[var(--ink-1)] px-3 text-sm text-slate-500 transition hover:border-white/20 hover:text-slate-300 lg:ml-0"
              >
                <Search className="h-4 w-4" />
                <span className="truncate">{t.nav.search}</span>
                <span className="ml-auto hidden items-center gap-1 sm:flex">
                  <span className="kbd">Ctrl</span>
                  <span className="kbd">K</span>
                </span>
              </button>
              <div className="ml-auto flex items-center gap-3">
                <MarketStatus />
                {demo && (
                  <span className="hidden items-center gap-1.5 rounded-md border border-amber-300/25 bg-amber-300/10 px-2 py-1 text-[11px] font-semibold text-amber-200 sm:flex">
                    <FlaskConical className="h-3 w-3" /> DEMO
                  </span>
                )}
              </div>
            </div>
            <TickerTape />
          </header>

          <main className="mx-auto min-w-0 max-w-[1480px] px-4 py-6 sm:px-6 lg:py-8">{isSSR || authLoading || loading ? <PageSkeleton /> : children}</main>
          <WelcomeDialog />
        </div>
        <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
      </div>
    </HealthGate>
  );
}

function PageSkeleton() {
  const t = useT();
  return (
    <div className="space-y-6" aria-busy="true" aria-label={t.shell.loading}>
      <div className="skeleton h-8 w-64" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-24" />
        ))}
      </div>
      <div className="skeleton h-80" />
    </div>
  );
}
