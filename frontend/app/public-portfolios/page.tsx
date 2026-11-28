"use client";

import { PublicNav } from "@/components/landing/public-nav";
import { RankingBoard } from "@/components/ranking/ranking-board";

export default function PublicPortfoliosPage() {
  return (
    <div className="min-h-screen bg-[var(--ink-0)]">
      <PublicNav />
      <main className="relative overflow-hidden">
        <div className="pointer-events-none absolute left-1/2 top-0 h-[520px] w-[1000px] -translate-x-1/2 bg-[radial-gradient(closest-side,rgba(217,180,90,0.12),transparent)]" />
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-50" />
        <div className="relative mx-auto max-w-6xl px-5 pb-24 pt-14 sm:px-8">
          <RankingBoard variant="public" />
        </div>
      </main>
    </div>
  );
}
