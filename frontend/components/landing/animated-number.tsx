"use client";

import { animate, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";

/**
 * Número que "cuenta" hasta su valor (al entrar en pantalla y en cada cambio).
 * Escribe directamente en el DOM para no re-renderizar en cada fotograma.
 */
export function AnimatedNumber({
  value,
  format,
  duration = 0.9,
  className,
  from,
}: {
  value: number;
  /** valor desde el que cuenta la primera vez; por defecto el propio valor (solo anima los cambios) */
  from?: number;
  format: (n: number) => string;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const fromRef = useRef(from ?? value);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || !inView) return;
    if (reduce) {
      el.textContent = format(value);
      fromRef.current = value;
      return;
    }
    const controls = animate(fromRef.current, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        el.textContent = format(v);
      },
    });
    fromRef.current = value;
    return () => controls.stop();
  }, [value, inView, reduce, duration, format]);

  return (
    <span ref={ref} className={className}>
      {format(value)}
    </span>
  );
}
