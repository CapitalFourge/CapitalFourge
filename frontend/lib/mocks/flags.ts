// Interruptor del modo demo. Módulo ligero a propósito: no importa nada de los mocks, así que
// leerlo no añade al bundle el esquema GraphQL ni el estado simulado (eso llega con `loadMocks()`).
//
// El demo está APAGADO por defecto (producción). Se enciende con:
//   NEXT_PUBLIC_USE_MOCKS=true   -> toda la app con datos simulados (`pnpm dev:mock`)
//   NEXT_PUBLIC_DEMO_BUTTON=true -> backend real + botón "Probar la demo" (p. ej. un preview)
export const DEMO_AVAILABLE =
  process.env.NEXT_PUBLIC_USE_MOCKS === "true" || process.env.NEXT_PUBLIC_DEMO_BUTTON === "true";

export const DEMO_FLAG = "cf_demo";

/** Borra la sesión simulada de este navegador. */
export function exitDemo() {
  try {
    window.localStorage.removeItem(DEMO_FLAG);
    window.localStorage.removeItem("access_token");
    window.localStorage.removeItem("user");
  } catch {
    /* nada que limpiar */
  }
}

export function isDemoMode(): boolean {
  if (process.env.NEXT_PUBLIC_USE_MOCKS === "true") return true;
  if (typeof window === "undefined") return false;
  try {
    if (!DEMO_AVAILABLE) {
      // Demo apagado (producción): limpia la sesión simulada de quien lo probó antes.
      if (window.localStorage.getItem(DEMO_FLAG) === "1") exitDemo();
      return false;
    }
    return window.localStorage.getItem(DEMO_FLAG) === "1";
  } catch {
    return false;
  }
}

/** Carga los mocks bajo demanda (chunk aparte). Al importarse instalan el mock REST si el demo está activo. */
export function loadMocks() {
  return import("./index");
}

/** Resuelve cuando la app puede hacer peticiones: en modo demo, tras instalar el mock REST. */
export function demoReady(): Promise<unknown> {
  return isDemoMode() ? loadMocks() : Promise.resolve();
}
