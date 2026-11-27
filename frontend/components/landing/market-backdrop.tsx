// Fondo del hero: una fila de velas japonesas muy tenue que "respira" en ola.
// Puro CSS (sin JS por fotograma); con prefers-reduced-motion queda estática.

const CANDLES = Array.from({ length: 56 }, (_, i) => {
  // Valores deterministas para que servidor y cliente pinten lo mismo.
  const trend = i / 56;
  const h = 18 + Math.abs(Math.sin(i * 1.3) * 34) + trend * 70;
  const up = Math.sin(i * 2.1) > -0.35;
  return { h: Math.round(h), wick: Math.round(h * 0.35 + 6), up, delay: (i % 14) * 0.18 };
});

export function MarketBackdrop() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 bottom-0 flex h-56 items-end justify-between gap-[6px] px-4 opacity-[0.16] [mask-image:linear-gradient(to_top,black_10%,transparent_95%),linear-gradient(to_right,transparent,black_20%,black_80%,transparent)] [mask-composite:intersect]"
    >
      {CANDLES.map((c, i) => (
        <div key={i} className="candle relative flex w-full max-w-[14px] flex-col items-center" style={{ animationDelay: `${c.delay}s` }}>
          <span className="w-px" style={{ height: c.wick, background: c.up ? "#3ee0a1" : "#fb7185" }} />
          <span className="w-full rounded-[2px]" style={{ height: c.h, background: c.up ? "#3ee0a1" : "#fb7185" }} />
        </div>
      ))}
    </div>
  );
}
