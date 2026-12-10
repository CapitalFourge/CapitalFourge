"use client";

// Sin animaciones de entrada: todo el texto llega visible en el HTML del servidor (SEO y sin JavaScript).

import Link from "next/link";
import { ArrowRight, Check, FlaskConical } from "lucide-react";

import { PublicNav } from "@/components/landing/public-nav";
import { GlowCard, Magnetic } from "@/components/landing/fx";
import { DEMO_AVAILABLE } from "@/lib/mocks/flags";
import { useT } from "@/lib/i18n/provider";

const H2 = "mt-3 text-3xl font-semibold tracking-[-0.03em] text-white sm:text-[40px]";

export default function SimuladorColombiaPage() {
  const S = useT().simulador;

  const ctas = (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <Magnetic>
        <Link href="/register" className="btn-primary group h-12 px-6 text-[15px]">
          {S.ctaRegister}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </Magnetic>
      {/* La demo solo existe donde está encendida (ver lib/mocks/flags.ts). */}
      {DEMO_AVAILABLE && (
        <Link href="/login" className="btn-secondary h-12 px-6 text-[15px]">
          <FlaskConical className="h-4 w-4 text-amber-300" />
          {S.ctaDemo}
        </Link>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--ink-0)]">
      <PublicNav />
      <main className="relative overflow-hidden">
        <div className="pointer-events-none absolute left-1/2 top-0 h-[520px] w-[1000px] -translate-x-1/2 bg-[radial-gradient(closest-side,rgba(217,180,90,0.11),transparent)]" />
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-50" />

        {/* Hero */}
        <section className="relative mx-auto max-w-4xl px-5 pb-20 pt-16 text-center sm:px-8">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-slate-300">
            <span className="status-dot-live" /> {S.badge}
          </p>
          <h1 className="mt-6 text-[36px] font-semibold leading-[1.08] tracking-[-0.035em] text-white sm:text-[56px]">{S.title}</h1>
          <p className="mx-auto mt-6 max-w-2xl text-[17px] leading-relaxed text-slate-400">{S.intro}</p>
          <div className="mt-8 flex justify-center">{ctas}</div>
        </section>

        {/* Qué es */}
        <section className="relative mx-auto max-w-3xl px-5 pb-20 sm:px-8">
          <h2 className={H2}>{S.whatTitle}</h2>
          <div className="mt-6 space-y-4 text-[16px] leading-relaxed text-slate-400">
            {S.whatBody.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </section>

        {/* Acciones de la BVC */}
        <section className="relative border-y border-white/[0.06] bg-[var(--ink-1)]">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
            <h2 className={H2}>{S.stocksTitle}</h2>
            <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-slate-400">{S.stocksIntro}</p>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {S.stocks.map((s) => (
                <li key={s} className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-[var(--ink-0)] px-4 py-3 text-sm text-slate-200">
                  <Check className="h-4 w-4 shrink-0 text-[var(--brand)]" />
                  {s}
                </li>
              ))}
            </ul>
            <div className="mt-8 max-w-3xl space-y-3 text-[16px] leading-relaxed text-slate-400">
              <p>{S.stocksCurrency}</p>
              <p>{S.stocksOther}</p>
              <p>{S.stocksTip}</p>
            </div>
          </div>
        </section>

        {/* Cómo empezar */}
        <section className="relative mx-auto max-w-6xl px-5 py-20 sm:px-8">
          <h2 className={H2}>{S.stepsTitle}</h2>
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {S.steps.map((step, i) => (
              <li key={step.title}>
                <GlowCard className="h-full p-6">
                  <span className="num font-mono text-sm font-semibold text-[var(--brand-hi)]">0{i + 1}</span>
                  <h3 className="mt-3 text-lg font-semibold text-white">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{step.desc}</p>
                </GlowCard>
              </li>
            ))}
          </ol>
          <p className="mt-6 max-w-3xl text-[15px] leading-relaxed text-slate-400">{S.stepsExtra}</p>
        </section>

        {/* Comparativa */}
        <section className="relative border-y border-white/[0.06] bg-[var(--ink-1)]">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
            <h2 className={H2}>{S.compareTitle}</h2>
            <p className="mt-4 max-w-3xl text-[16px] leading-relaxed text-slate-400">{S.compareIntro}</p>
            {/* En móvil la tabla se desplaza en horizontal dentro de su caja, sin ensanchar la página. */}
            <div className="mt-8 overflow-x-auto rounded-xl border border-white/[0.07] bg-[var(--ink-0)]" tabIndex={0} role="region" aria-label={S.compareCaption}>
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <caption className="sr-only">{S.compareCaption}</caption>
                <thead>
                  <tr>
                    {S.compareCols.map((c) => (
                      <th key={c} scope="col" className="border-b border-white/[0.08] px-4 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-slate-300">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {S.compareRows.map(([name, ...cells], i) => (
                    <tr key={name} className={i === 0 ? "bg-[var(--brand)]/[0.06]" : undefined}>
                      <th scope="row" className="border-b border-white/[0.05] px-4 py-3 align-top font-semibold text-white">
                        {name}
                      </th>
                      {cells.map((cell, j) => (
                        <td key={j} className="border-b border-white/[0.05] px-4 py-3 align-top leading-relaxed text-slate-300">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="mt-8 max-w-3xl space-y-2 text-[15px] leading-relaxed text-slate-400">
              {S.compareNotes.map((note) => (
                <li key={note} className="flex items-start gap-3">
                  <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand)]" />
                  {note}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-slate-400">{S.compareSource}</p>
          </div>
        </section>

        {/* Preguntas frecuentes */}
        <section className="relative mx-auto max-w-4xl px-5 py-20 sm:px-8">
          <h2 className={H2}>{S.faqTitle}</h2>
          <dl className="mt-10 grid gap-4">
            {S.faq.map(({ q, a }) => (
              <GlowCard key={q} className="p-6">
                <dt className="text-lg font-semibold text-white">{q}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-slate-400">{a}</dd>
              </GlowCard>
            ))}
          </dl>
        </section>

        {/* CTA */}
        <section className="relative mx-auto max-w-6xl px-5 pb-16 sm:px-8">
          <div className="relative overflow-hidden rounded-2xl border border-[var(--brand)]/25 bg-gradient-to-br from-[var(--brand)]/[0.12] via-[var(--ink-1)] to-[var(--ink-1)] p-8 sm:p-12">
            <div className="relative flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="max-w-xl text-2xl font-semibold tracking-tight text-white sm:text-3xl">{S.ctaTitle}</h2>
                <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-slate-300">{S.ctaBody}</p>
              </div>
              {ctas}
            </div>
          </div>
        </section>

        {/* Aviso legal */}
        <section className="relative mx-auto max-w-3xl px-5 pb-24 sm:px-8">
          <p className="text-center text-xs leading-relaxed text-slate-400">{S.disclaimer}</p>
        </section>
      </main>
    </div>
  );
}
