import { useId } from "react";

import { cn } from "@/lib/utils";

/**
 * Marca de Capital Fourge: un yunque (la forja) con tres barras que suben (el capital).
 * Vectorial e inline: se ve nítida a cualquier tamaño, desde el favicon hasta el hero.
 * El mismo dibujo vive en public/brand/mark.svg para usos fuera de React.
 */
export function LogoMark({ className, title }: { className?: string; title?: string }) {
  const gid = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <defs>
        <linearGradient id={`cf-g-${gid}`} x1="0" y1="13" x2="0" y2="51" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#72F4C2" />
          <stop offset="1" stopColor="#14A08A" />
        </linearGradient>
      </defs>
      <g fill={`url(#cf-g-${gid})`}>
        <path d="M3 17.6C9.5 15 14.5 14 21 14h38v7.5H35.5c-3.6 0-5.8 2.7-5.8 6.3V39.5c0 2.6 2.4 4.4 6.3 5V50H12v-5.5c3.9-.6 6.3-2.4 6.3-5V27.8c0-3.4-2.2-5.7-5.6-6.2C9 21 5.7 19.8 3 17.6Z" />
        <rect x="39" y="40" width="5" height="10" rx="1" />
        <rect x="46" y="33" width="5" height="17" rx="1" />
        <rect x="53" y="26" width="5" height="24" rx="1" />
      </g>
    </svg>
  );
}

const SIZES = {
  sm: { mark: "h-7 w-7", text: "text-[15px]", gap: "gap-2" },
  md: { mark: "h-8 w-8", text: "text-[17px]", gap: "gap-2.5" },
  lg: { mark: "h-10 w-10", text: "text-xl", gap: "gap-3" },
} as const;

export function Logo({ size = "md", className, wordmark = true }: { size?: keyof typeof SIZES; className?: string; wordmark?: boolean }) {
  const s = SIZES[size];
  return (
    <span className={cn("inline-flex items-center", s.gap, className)}>
      <LogoMark className={cn(s.mark, "shrink-0")} title={wordmark ? undefined : "Capital Fourge"} />
      {wordmark && (
        <span className={cn("font-semibold leading-none tracking-[-0.02em] text-white", s.text)}>
          Capital<span className="text-[var(--brand)]"> Fourge</span>
        </span>
      )}
    </span>
  );
}
