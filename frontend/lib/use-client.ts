"use client";

import { useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

/** true solo en el cliente tras hidratar; false en SSR y durante la hidratación (sin setState en efectos). */
export function useIsClient() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
}

/** Lee un valor del navegador (localStorage, flags…) de forma segura para SSR. */
export function useClientValue<T>(read: () => T, serverValue: T) {
  return useSyncExternalStore(noopSubscribe, read, () => serverValue);
}
