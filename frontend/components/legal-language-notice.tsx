"use client";

import { Languages } from "lucide-react";

import { useI18n } from "@/lib/i18n/provider";

/**
 * Los textos legales solo existen en español (traducirlos exige revisión jurídica).
 * En inglés mostramos este aviso para no fingir una traducción oficial.
 */
export function LegalLanguageNotice() {
  const { locale } = useI18n();
  if (locale !== "en") return null;
  return (
    <div className="mb-6 flex items-start gap-3 rounded-lg border border-[var(--brand)]/25 bg-[var(--brand)]/[0.06] p-4 text-sm text-slate-200">
      <Languages className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]" />
      <p>
        This legal text is currently available in Spanish only, and the Spanish version is the one that applies. An English translation reviewed by a lawyer is on the way.
      </p>
    </div>
  );
}
