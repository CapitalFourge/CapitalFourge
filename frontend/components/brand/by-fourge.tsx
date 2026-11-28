/* eslint-disable @next/next/no-img-element -- logos vectoriales del kit de Fourge */
import { cn } from "@/lib/utils";

/**
 * Endorsement «Capital Fourge by Fourge», según la guía de marca de Fourge (v1.1):
 * - variant="full"   → «by» + símbolo + palabra Fourge (versiones A/B): para quien aún no conoce Fourge
 *                      (landing, login, registro, pie de página público).
 * - variant="symbol" → «by» + solo el símbolo (versión D): donde Fourge ya se conoce (dentro de la app).
 * «by» va en Sora SemiBold, color Slate on-dark (#9AA1B4), con la misma altura que «Fourge».
 * Assets copiados tal cual del kit: public/brand/fourge/.
 */
export function ByFourge({
  variant = "full",
  size = 12,
  className,
}: {
  variant?: "full" | "symbol";
  /** altura de mayúscula de «Fourge» en px (la guía pide ~36 % de la altura del nombre del producto) */
  size?: number;
  className?: string;
}) {
  // En el SVG horizontal la mayúscula mide 112 de 256 unidades; el símbolo ocupa 220 de 256.
  const fullHeight = (size * 256) / 112;
  const symbolHeight = size * 1.18;
  return (
    <span
      className={cn("inline-flex items-center gap-[0.45em] leading-none text-[#9AA1B4]", className)}
      style={{ fontSize: size * 1.38 }}
      role="img"
      aria-label="by Fourge"
    >
      <span className="font-[family-name:var(--font-sora)] font-semibold tracking-[-0.01em]">by</span>
      {variant === "full" ? (
        <img src="/brand/fourge/fourge-horizontal-dark.svg" alt="Fourge" style={{ height: fullHeight }} className="block w-auto" draggable={false} />
      ) : (
        <img src="/brand/fourge/fourge-symbol-dark.svg" alt="Fourge" style={{ height: symbolHeight, width: symbolHeight }} className="block" draggable={false} />
      )}
    </span>
  );
}

/** Logo de Capital Fourge con el endorsement en línea, separado por un filete (versión B «Separador»). */
export function LogoWithEndorsement({
  logo,
  variant = "full",
  size = 11,
  className,
}: {
  logo: React.ReactNode;
  variant?: "full" | "symbol";
  size?: number;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-3", className)}>
      {logo}
      <span className="h-6 w-px bg-white/15" aria-hidden />
      <ByFourge variant={variant} size={size} />
    </span>
  );
}
