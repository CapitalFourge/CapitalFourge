// Punto de entrada del modo demo.
//
// Se activa de dos formas:
//   1. NEXT_PUBLIC_USE_MOCKS=true  (ej. `pnpm dev:mock`) => toda la app usa datos simulados.
//   2. Botón "Probar la demo" del login => guarda `cf_demo=1` en localStorage solo para ese navegador.
//
// En modo demo ninguna petición sale al backend: GraphQL se ejecuta en el navegador
// contra una copia del esquema real y las rutas REST (auth, health) se responden aquí.

import { ApolloLink, Observable } from "@apollo/client";
import { buildSchema, execute, type GraphQLSchema } from "graphql";

import { backendSchemaSDL, mockSchemaExtensions } from "./schema";
import { makeDemoToken, restUser, rootValue } from "./resolvers";
import * as store from "./store";

const DEMO_FLAG = "cf_demo";

export function isDemoMode(): boolean {
  if (process.env.NEXT_PUBLIC_USE_MOCKS === "true") return true;
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(DEMO_FLAG) === "1";
  } catch {
    return false;
  }
}

/** Activa el demo en este navegador e inicia sesión con el usuario simulado. */
export function enterDemo() {
  window.localStorage.setItem(DEMO_FLAG, "1");
  installFetchMock();
  const token = makeDemoToken();
  window.localStorage.setItem("access_token", token);
  window.localStorage.setItem("user", JSON.stringify(restUser()));
}

export function exitDemo() {
  try {
    window.localStorage.removeItem(DEMO_FLAG);
    window.localStorage.removeItem("access_token");
    window.localStorage.removeItem("user");
  } catch {
    /* nada que limpiar */
  }
}

export { resetDemo } from "./store";

// ---------------------------------------------------------------------------
// Apollo link
// ---------------------------------------------------------------------------
let schema: GraphQLSchema | null = null;

function getSchema() {
  if (!schema) schema = buildSchema(backendSchemaSDL + "\n" + mockSchemaExtensions);
  return schema;
}

/** Latencia artificial para que los estados de carga se vean como en producción. */
function latency() {
  return 120 + Math.random() * 220;
}

export function createMockLink() {
  return new ApolloLink(
    (operation) =>
      new Observable((observer) => {
        const timer = setTimeout(async () => {
          try {
            store.processOrders();
            const result = await execute({
              schema: getSchema(),
              document: operation.query,
              rootValue,
              variableValues: operation.variables,
              operationName: operation.operationName,
            });
            if (result.errors?.length) {
              console.warn(`[demo] ${operation.operationName}:`, result.errors.map((e) => e.message).join("; "));
            }
            observer.next(result as never);
            observer.complete();
          } catch (err) {
            observer.error(err);
          }
        }, latency());
        return () => clearTimeout(timer);
      })
  );
}

// ---------------------------------------------------------------------------
// REST (fetch) — auth, health y reportes
// ---------------------------------------------------------------------------
let fetchInstalled = false;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

export function installFetchMock() {
  if (fetchInstalled || typeof window === "undefined") return;
  fetchInstalled = true;
  const realFetch = window.fetch.bind(window);

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const path = url.replace(/^https?:\/\/[^/]+/, "").replace(/^undefined/, "");
    const wait = () => new Promise((r) => setTimeout(r, latency()));

    if (path.includes("/actuator/health")) {
      await wait();
      return json({
        status: "UP",
        timestamp: new Date().toISOString(),
        checks: {
          database: { status: "UP", details: "Modo demo: datos en memoria" },
          redis: { status: "UP", details: "Modo demo" },
          "data-collector": { status: "UP", details: "Precios simulados" },
        },
      });
    }
    if (path.includes("/api/auth/login") || path.includes("/api/auth/refresh")) {
      await wait();
      return json({ token: makeDemoToken(), user: restUser() });
    }
    if (path.includes("/api/auth/register")) {
      await wait();
      return json({ message: "Cuenta demo creada", token: makeDemoToken(), user: restUser() }, 201);
    }
    if (path.includes("/api/auth/logout")) {
      return json({ ok: true });
    }
    if (path.includes("/api/users/me")) {
      await wait();
      return json(restUser());
    }
    if (path.includes("/api/reports/portfolio/")) {
      await wait();
      const id = path.split("/").pop();
      const text = `Capital Fourge — reporte demo del portafolio ${id}\nGenerado ${new Date().toLocaleString("es-CO")}`;
      return new Response(new Blob([text], { type: "text/plain" }), { status: 200 });
    }
    return realFetch(input, init);
  };
}

// Instalación temprana: antes de que AuthContext valide la sesión en su primer efecto.
if (typeof window !== "undefined" && isDemoMode()) {
  installFetchMock();
}
