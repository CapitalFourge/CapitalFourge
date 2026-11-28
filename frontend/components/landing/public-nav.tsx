"use client";

// Barra de navegación de las páginas públicas (landing, ranking, portafolio compartido).
// Si hay sesión ofrece volver al panel; si no, ingresar o crear cuenta.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard } from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { LogoWithEndorsement } from "@/components/brand/by-fourge";
import { useAuth } from "@/lib/auth/AuthContext";
import { useIsClient } from "@/lib/use-client";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";

const LINKS = [
  { href: "/#como-funciona", key: "howItWorks" },
  { href: "/#mercados", key: "markets" },
  { href: "/public-portfolios", key: "ranking" },
  { href: "/about", key: "about" },
] as const;

export function PublicNav() {
  const t = useT();
  const pathname = usePathname();
  const { isAuthenticated } = useAuth();
  const ready = useIsClient();
  const loggedIn = ready && isAuthenticated;

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[var(--ink-0)]/80 backdrop-blur-xl" style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}>
      <nav className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-5 sm:px-8" aria-label={t.nav.mainNav}>
        <Link href="/" aria-label={t.nav.home}>
          <span className="hidden sm:inline-flex">
            <LogoWithEndorsement logo={<Logo size="md" />} variant="full" size={10} />
          </span>
          <span className="sm:hidden">
            <Logo size="sm" />
          </span>
        </Link>
        <div className="hidden items-center gap-6 text-sm md:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn("transition-colors hover:text-white", pathname === l.href ? "text-white" : "text-slate-400")}
              aria-current={pathname === l.href ? "page" : undefined}
            >
              {t.nav[l.key]}
            </Link>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          {loggedIn ? (
            <Link href="/dashboard" className="btn-primary h-9">
              <LayoutDashboard className="h-4 w-4" /> {t.nav.goToPanel}
            </Link>
          ) : (
            <>
              <Link href="/login" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition hover:text-white sm:block">
                {t.nav.login}
              </Link>
              <Link href="/register" className="btn-primary h-9">
                {t.nav.register}
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
