"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, BookOpen, Globe, MapPin, Shield, Target, Users } from "lucide-react";

import { PublicNav } from "@/components/landing/public-nav";
import { GlowCard, Magnetic } from "@/components/landing/fx";
import { useT } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;
const PRINCIPLE_ICONS = [Target, Shield, BookOpen, Globe, Users];

export default function AboutPage() {
  const A = useT().about;
  const reduce = useReducedMotion();
  const reveal = (delay = 0) =>
    reduce
      ? {}
      : { initial: { opacity: 0, y: 16 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-60px" }, transition: { duration: 0.55, ease: EASE, delay } };

  return (
    <div className="min-h-screen bg-[var(--ink-0)]">
      <PublicNav />
      <main className="relative overflow-hidden">
        <div className="pointer-events-none absolute left-1/2 top-0 h-[520px] w-[1000px] -translate-x-1/2 bg-[radial-gradient(closest-side,rgba(217,180,90,0.11),transparent)]" />
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-50" />

        {/* Hero */}
        <section className="relative mx-auto max-w-4xl px-5 pb-20 pt-16 text-center sm:px-8">
          <motion.p {...reveal(0)} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-slate-300">
            <span className="status-dot-live" /> {A.badge}
          </motion.p>
          <motion.h1 {...reveal(0.08)} className="mt-6 text-[40px] font-semibold leading-[1.05] tracking-[-0.035em] text-white sm:text-[60px]">
            {A.titleA}
            <br />
            <span className="text-gold">{A.titleB}</span>.
          </motion.h1>
          <motion.p {...reveal(0.16)} className="mx-auto mt-6 max-w-2xl text-[17px] leading-relaxed text-slate-400">
            {A.intro}
          </motion.p>
        </section>

        {/* Principios */}
        <section className="relative mx-auto max-w-6xl px-5 pb-24 sm:px-8">
          <motion.div {...reveal()}>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--brand)]">{A.principlesEyebrow}</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-white sm:text-[40px]">{A.principlesTitle}</h2>
          </motion.div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {A.principles.map((p, i) => {
              const Icon = PRINCIPLE_ICONS[i] ?? Target;
              return (
                <motion.div key={p.title} {...reveal(i * 0.06)}>
                  <GlowCard className="h-full p-6">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--brand)]/10 text-[var(--brand)]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="mt-5 text-lg font-semibold text-white">{p.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-400">{p.desc}</p>
                  </GlowCard>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Hitos */}
        <section className="relative border-y border-white/[0.06] bg-[var(--ink-1)]">
          <div className="mx-auto max-w-4xl px-5 py-24 sm:px-8">
            <motion.div {...reveal()} className="text-center">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--brand)]">{A.milestonesEyebrow}</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-white sm:text-[40px]">{A.milestonesTitle}</h2>
            </motion.div>
            <ol className="relative mt-14 space-y-8 border-l border-white/10 pl-8">
              {A.milestones.map((m, i) => {
                const future = i === A.milestones.length - 1;
                return (
                  <motion.li key={`${m.year}-${m.title}`} {...reveal(i * 0.08)} className="relative">
                    <span
                      className={cn(
                        "absolute -left-[41px] top-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[var(--ink-1)]",
                        future ? "bg-white/20" : "bg-[var(--brand)] shadow-[0_0_14px_rgba(217,180,90,0.6)]"
                      )}
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="num font-mono text-sm font-semibold text-[var(--brand-hi)]">{m.year}</span>
                      {future && <span className="chip">{A.upcoming}</span>}
                    </div>
                    <h3 className="mt-1 text-lg font-semibold text-white">{m.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-400">{m.desc}</p>
                  </motion.li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* Equipo + tecnología */}
        <section className="relative mx-auto grid max-w-6xl gap-14 px-5 py-24 sm:px-8 lg:grid-cols-2">
          <motion.div {...reveal()}>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--brand)]">{A.teamEyebrow}</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-white sm:text-[36px]">{A.teamTitle}</h2>
            <GlowCard className="mt-8 p-6">
              <div className="flex items-center gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--brand-hi)] to-[var(--brand-lo)] text-sm font-semibold text-[var(--brand-ink)]">CF</span>
                <div>
                  <p className="font-semibold text-white">{A.founderRole}</p>
                  <p className="flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3 w-3" /> {A.location}
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-slate-400">{A.founderBio}</p>
            </GlowCard>
          </motion.div>
          <motion.div {...reveal(0.1)}>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--brand)]">{A.techEyebrow}</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-white sm:text-[36px]">{A.techTitle}</h2>
            <dl className="mt-8 divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.07] bg-[var(--ink-1)]">
              {A.tech.map((row) => (
                <div key={row.label} className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-500">{row.label}</dt>
                  <dd className="text-sm text-slate-200">{row.tech}</dd>
                </div>
              ))}
            </dl>
          </motion.div>
        </section>

        {/* Filosofía */}
        <section className="relative border-t border-white/[0.06]">
          <div className="mx-auto max-w-3xl px-5 py-24 text-center sm:px-8">
            <motion.div {...reveal()}>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--brand)]">{A.philosophyEyebrow}</p>
              <blockquote className="mt-5 text-[28px] font-semibold leading-tight tracking-[-0.02em] text-white sm:text-[40px]">
                “<span className="text-gold">{A.quote}</span>”
              </blockquote>
              <div className="mx-auto mt-8 max-w-2xl space-y-4 text-left text-[16px] leading-relaxed text-slate-400">
                <p>{A.philosophyA}</p>
                <p>
                  {A.philosophyB} <strong className="text-white">{A.philosophyStrong}</strong>.
                </p>
                <ul className="space-y-2">
                  {A.philosophyPoints.map((point) => (
                    <li key={point} className="flex items-start gap-3">
                      <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand)]" />
                      {point}
                    </li>
                  ))}
                </ul>
                <p className="text-slate-300">{A.philosophyEnd}</p>
              </div>
            </motion.div>
          </div>
        </section>

        {/* CTA */}
        <section className="relative mx-auto max-w-6xl px-5 pb-24 sm:px-8">
          <div className="relative overflow-hidden rounded-2xl border border-[var(--brand)]/25 bg-gradient-to-br from-[var(--brand)]/[0.12] via-[var(--ink-1)] to-[var(--ink-1)] p-8 sm:p-12">
            <div className="relative flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm text-[var(--brand-hi)]">{A.ctaEyebrow}</p>
                <h2 className="mt-2 max-w-xl text-2xl font-semibold tracking-tight text-white sm:text-3xl">{A.ctaTitle}</h2>
              </div>
              <Magnetic>
                <Link href="/register" className="btn-primary group h-12 shrink-0 px-6 text-[15px]">
                  {A.ctaButton}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </Magnetic>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
