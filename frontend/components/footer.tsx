"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Github, Instagram, Linkedin, Mail, MapPin, Twitter } from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { ByFourge } from "@/components/brand/by-fourge";

// Rutas de la aplicación (área privada): ahí el pie de marketing estorba.
const APP_ROUTES = ["/dashboard", "/portfolio", "/explorer", "/transactions", "/settings", "/admin", "/leaderboard"];

const COLUMNS = [
  {
    title: "Producto",
    links: [
      { href: "/#como-funciona", label: "Cómo funciona" },
      { href: "/#mercados", label: "Mercados" },
      { href: "/public-portfolios", label: "Ranking público" },
      { href: "/register", label: "Crear cuenta" },
    ],
  },
  {
    title: "Empresa",
    links: [
      { href: "/about", label: "Sobre nosotros" },
      { href: "/terms", label: "Términos" },
      { href: "/privacy", label: "Privacidad" },
    ],
  },
];

const SOCIAL = [
  { Icon: Twitter, href: "#", label: "Twitter" },
  { Icon: Instagram, href: "#", label: "Instagram" },
  { Icon: Linkedin, href: "#", label: "LinkedIn" },
  { Icon: Github, href: "#", label: "GitHub" },
  { Icon: Mail, href: "mailto:hola@capitalfourge.com", label: "Email" },
];

export function Footer() {
  const pathname = usePathname() ?? "";
  if (APP_ROUTES.some((r) => pathname === r || pathname.startsWith(`${r}/`))) return null;

  return (
    <footer className="relative mt-auto overflow-hidden border-t border-white/[0.07] bg-[var(--ink-0)]">
      {/* línea dorada superior */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--brand)]/60 to-transparent" />
      <div className="pointer-events-none absolute left-1/2 top-0 h-64 w-[720px] -translate-x-1/2 bg-[radial-gradient(closest-side,rgba(217,180,90,0.08),transparent)]" />

      <div className="relative mx-auto max-w-6xl px-5 pt-16 sm:px-8">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1.1fr]">
          <div>
            <Link href="/" className="inline-flex flex-col items-start gap-2.5" aria-label="Capital Fourge, inicio">
              <Logo size="lg" />
              <ByFourge size={11} />
            </Link>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-slate-400">
              La primera app de Fourge: un simulador para aprender, practicar y dominar la inversión con dinero ficticio y precios reales.
            </p>
            <div className="mt-6 flex gap-2">
              {SOCIAL.map(({ Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.02] text-slate-400 transition hover:-translate-y-0.5 hover:border-[var(--brand)]/50 hover:text-[var(--brand-hi)]"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">{col.title}</p>
              <ul className="mt-5 space-y-3 text-sm">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="group inline-flex items-center gap-1 text-slate-300 transition-colors hover:text-white">
                      {l.label}
                      <ArrowUpRight className="h-3 w-3 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">Estado</p>
            <ul className="mt-5 space-y-3 text-sm text-slate-300">
              <li className="flex items-center gap-2.5">
                <span className="status-dot-live" /> Cripto en vivo 24/7
              </li>
              <li className="flex items-center gap-2.5">
                <span className="inline-block h-2 w-2 rounded-full bg-[var(--brand)]" /> Precios de Yahoo Finance
              </li>
              <li className="flex items-center gap-2.5 text-slate-400">
                <MapPin className="h-3.5 w-3.5" /> Buenos Aires, Argentina
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-3 border-t border-white/[0.07] py-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} Capital Fourge · Un producto de Fourge. Todos los derechos reservados.</p>
          <p className="font-mono uppercase tracking-[0.14em]">Where financial knowledge takes shape</p>
        </div>
      </div>

      {/* marca grande de cierre */}
      <p
        aria-hidden
        className="pointer-events-none -mb-[0.22em] select-none whitespace-nowrap text-center text-[12.5vw] font-semibold leading-none tracking-[-0.05em] text-transparent [-webkit-text-stroke:1px_rgba(217,180,90,0.18)] [background:linear-gradient(180deg,rgba(217,180,90,0.10),transparent_75%)] [-webkit-background-clip:text] [background-clip:text]"
      >
        Capital Fourge
      </p>
    </footer>
  );
}
