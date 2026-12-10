/* eslint-disable @next/next/no-img-element -- el logo es un SVG vectorial: <img> lo pinta nítido sin optimizador */
import { useId } from "react";

import { cn } from "@/lib/utils";

/**
 * Marca original de Capital Fourge (yunque + barras de crecimiento), en vectorial.
 * Trazos tomados de public/logo.svg; también existe como archivo en public/brand/mark.svg.
 */
export function LogoMark({ className, title }: { className?: string; title?: string }) {
  const gid = useId().replace(/:/g, "");
  return (
    <svg viewBox="-4 -2 270 168" fill="none" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <defs>
        <linearGradient id={`cf-g-${gid}`} x1="0" y1="163" x2="0" y2="1" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#C99A3C" />
          <stop offset=".86" stopColor="#F3DC9B" />
        </linearGradient>
      </defs>
      <g fill={`url(#cf-g-${gid})`}>
        <path d="M262.16,1v20.19c-7.27,3.5-15.25,5.64-22.67,9.02-7.42,3.38-16.03,8.21-22.06,13.71-9.33,8.52-11.7,22.64-18.62,32.99l-79.63,50.93-.37,34.13c-.11.24-.93,1.03-1.01,1.03h-45.23v-30.92c14.14-5.36,27.78-14.93,36.4-27.48,10.98-15.99,13.47-37.29-7.43-45.94-9.32-3.86-19.01-3.03-28.7-4C44.93,51.86,12.77,40.07,0,13.27l86.87-.52c.94-3.96-.11-7.75,0-11.75h175.29Z" />
        <polygon points="243.25 62.33 243.25 163 221.28 163 221.28 75.61 222.97 75.03 243.25 62.33" />
        <path d="M212.08,82.26v80.74h-21.46v-67.71c7.19-4.24,13.94-9.47,21.46-13.03Z" />
        <polygon points="181.42 101.68 181.42 163 159.95 163 159.95 114.45 181.42 101.68" />
        <polygon points="128.78 134.64 150.75 121.1 150.75 163 128.78 163 128.78 134.64" />
      </g>
    </svg>
  );
}

const HEIGHTS = { sm: "h-7", md: "h-8", lg: "h-10", xl: "h-14" } as const;

/** Logo completo (marca + CAPITAL / FOURGE), vectorial desde public/brand/logo-full.svg. */
export function Logo({ size = "md", className }: { size?: keyof typeof HEIGHTS; className?: string }) {
  return <img src="/brand/logo-full.svg" alt="Capital Fourge" width={998} height={168} className={cn("block w-auto select-none", HEIGHTS[size], className)} draggable={false} />;
}
