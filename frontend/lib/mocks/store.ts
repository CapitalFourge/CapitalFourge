// Estado en memoria (persistido en localStorage) del modo demo.
// Replica las reglas de negocio del portfolio-manager lo suficiente para
// probar todas las pantallas: caja global, asignación a portafolios,
// compras/ventas a mercado, órdenes límite (con llenado automático) y ranking.

import { getFormatLocale } from "@/lib/format";

import { MOCK_ASSETS, findAsset, getDailyHistory, getLivePrice, round } from "./market";

// v2: el usuario demo ya no es ADMIN (el panel de administración es privado).
const STORAGE_KEY = "cf_demo_state_v2";
const DAY_MS = 86_400_000;

export const DEMO_USER_ID = "u-demo";

export interface UserRec {
  id: string;
  username: string;
  email: string;
  cashBalance: number;
  lockedBalance: number;
  language: string;
  role: string;
  active: boolean;
  createdAt: string;
  showWelcome: boolean;
}

export interface PositionRec {
  symbol: string;
  quantity: number;
  averagePurchasePrice: number;
}

export interface PortfolioRec {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  allocatedCash: number;
  lockedCash: number;
  totalAssigned: number;
  totalWithdrawn: number;
  isDefault: boolean;
  isPublic: boolean;
  shareSlug: string;
  createdAt: string;
  positions: PositionRec[];
}

export interface TxRec {
  id: string;
  portfolioId: string;
  symbol: string;
  type: string;
  quantity: number;
  price: number;
  totalAmount: number;
  timestamp: string;
  balanceTransaction: number;
  totalValue: number;
}

export interface OrderRec {
  id: string;
  portfolioId: string;
  userId: string;
  type: "BUY_LIMIT" | "SELL_LIMIT";
  symbol: string;
  targetPrice: number;
  quantity: number | null;
  usdAmount: number | null;
  status: string;
  createdAt: string;
  expiresAt: string | null;
  filledPrice: number | null;
  filledQuantity: number | null;
  filledAt: string | null;
  lockedAmount: number;
}

export interface FeedbackRec {
  id: string;
  userId: string;
  username: string;
  category: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface DemoState {
  version: 1;
  seq: number;
  users: UserRec[];
  portfolios: PortfolioRec[];
  transactions: TxRec[];
  orders: OrderRec[];
  feedbacks: FeedbackRec[];
}

export class DemoError extends Error {}

let state: DemoState | null = null;

// ---------------------------------------------------------------------------
// Persistencia
// ---------------------------------------------------------------------------
export function getState(): DemoState {
  if (state) return state;
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DemoState;
        if (parsed.version === 1) {
          state = parsed;
          return state;
        }
      }
    } catch {
      /* estado corrupto: se regenera */
    }
  }
  state = seed();
  save();
  return state;
}

export function save() {
  if (typeof window === "undefined" || !state) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* sin almacenamiento disponible: el demo sigue en memoria */
  }
}

export function resetDemo() {
  state = seed();
  save();
}

function nextId(prefix: string) {
  const s = getState();
  s.seq += 1;
  return `${prefix}-${s.seq}`;
}

function slugify(name: string) {
  return (
    name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "portafolio"
  );
}

// ---------------------------------------------------------------------------
// Lecturas derivadas
// ---------------------------------------------------------------------------
export function me(): UserRec {
  const u = getState().users.find((x) => x.id === DEMO_USER_ID);
  if (!u) throw new DemoError(demoText("Usuario demo no encontrado", "Demo user not found"));
  return u;
}

export function positionsValue(p: PortfolioRec) {
  return p.positions.reduce((sum, pos) => sum + pos.quantity * getLivePrice(pos.symbol), 0);
}

export function totalValue(p: PortfolioRec) {
  return p.allocatedCash + p.lockedCash + positionsValue(p);
}

export function performance(p: PortfolioRec) {
  const net = p.totalAssigned - p.totalWithdrawn;
  if (net <= 0) return 0;
  return ((totalValue(p) - net) / net) * 100;
}

export function myPortfolios() {
  return getState().portfolios.filter((p) => p.userId === DEMO_USER_ID);
}

export function findPortfolio(id: string) {
  const p = getState().portfolios.find((x) => x.id === id);
  if (!p) throw new DemoError(demoText("Portafolio no encontrado", "Portfolio not found"));
  return p;
}

function ownPortfolio(id: string) {
  const p = findPortfolio(id);
  if (p.userId !== DEMO_USER_ID) throw new DemoError(demoText("No tienes permiso sobre este portafolio", "You don't have access to this portfolio"));
  return p;
}

// ---------------------------------------------------------------------------
// Operaciones
// ---------------------------------------------------------------------------
/** Cierre del día de `iso` (para valorar operaciones históricas de la semilla a su precio de entonces). */
function priceAt(symbol: string, iso?: string) {
  if (!iso) return getLivePrice(symbol);
  const day = iso.slice(0, 10);
  const hist = getDailyHistory(symbol, 365);
  const candle = [...hist].reverse().find((c) => c.date <= day);
  return candle?.close ?? getLivePrice(symbol);
}

function pushTx(p: PortfolioRec, tx: Omit<TxRec, "id" | "portfolioId" | "totalValue" | "timestamp"> & { timestamp?: string }) {
  const value = p.allocatedCash + p.lockedCash + p.positions.reduce((sum, pos) => sum + pos.quantity * priceAt(pos.symbol, tx.timestamp), 0);
  getState().transactions.push({
    ...tx,
    id: nextId("tx"),
    portfolioId: p.id,
    timestamp: tx.timestamp ?? new Date().toISOString(),
    totalValue: round(value),
  });
}

export function deposit(amount: number) {
  if (!(amount > 0)) throw new DemoError(demoText("El monto debe ser mayor a cero", "The amount must be greater than zero"));
  const u = me();
  u.cashBalance = round(u.cashBalance + amount);
  save();
  return u;
}

export function withdraw(amount: number) {
  if (!(amount > 0)) throw new DemoError(demoText("El monto debe ser mayor a cero", "The amount must be greater than zero"));
  const u = me();
  if (amount > u.cashBalance) throw new DemoError(demoText("Saldo insuficiente en tu billetera", "Not enough balance in your wallet"));
  u.cashBalance = round(u.cashBalance - amount);
  save();
  return u;
}

export function assignCash(portfolioId: string, amount: number, timestamp?: string) {
  if (!(amount > 0)) throw new DemoError(demoText("El monto debe ser mayor a cero", "The amount must be greater than zero"));
  const u = me();
  const p = ownPortfolio(portfolioId);
  if (amount > u.cashBalance + 1e-9) throw new DemoError(demoText("Saldo insuficiente en tu billetera", "Not enough balance in your wallet"));
  u.cashBalance = round(u.cashBalance - amount);
  p.allocatedCash = round(p.allocatedCash + amount);
  p.totalAssigned = round(p.totalAssigned + amount);
  pushTx(p, { symbol: "USD", type: "DEPOSIT", quantity: amount, price: 1, totalAmount: amount, balanceTransaction: amount, timestamp });
  save();
  return p;
}

export function withdrawAssignedCash(portfolioId: string, amount: number) {
  if (!(amount > 0)) throw new DemoError(demoText("El monto debe ser mayor a cero", "The amount must be greater than zero"));
  const u = me();
  const p = ownPortfolio(portfolioId);
  if (amount > p.allocatedCash + 1e-9) throw new DemoError(demoText("El portafolio no tiene suficiente efectivo libre", "The portfolio doesn't have enough free cash"));
  p.allocatedCash = round(p.allocatedCash - amount);
  p.totalWithdrawn = round(p.totalWithdrawn + amount);
  u.cashBalance = round(u.cashBalance + amount);
  pushTx(p, { symbol: "USD", type: "WITHDRAWAL", quantity: amount, price: 1, totalAmount: amount, balanceTransaction: -amount });
  save();
  return p;
}

function assertSymbol(symbol: string) {
  const a = findAsset(symbol);
  if (!a) throw new DemoError(demoText(`Símbolo desconocido: ${symbol}`, `Unknown symbol: ${symbol}`));
  return a.symbol;
}

export function buy(p: PortfolioRec, symbol: string, quantity: number, price: number, timestamp?: string, fromLocked = 0) {
  const sym = assertSymbol(symbol);
  if (!(quantity > 0)) throw new DemoError(demoText("La cantidad debe ser mayor a cero", "The quantity must be greater than zero"));
  if (!(price > 0)) throw new DemoError(demoText("Precio inválido", "Invalid price"));
  const cost = quantity * price;
  const fromFree = cost - fromLocked;
  if (fromFree > p.allocatedCash + 1e-6) {
    throw new DemoError(demoText(`Efectivo insuficiente en el portafolio (disponible ${p.allocatedCash.toFixed(2)} USD)`, `Not enough cash in the portfolio (available ${p.allocatedCash.toFixed(2)} USD)`));
  }
  p.allocatedCash = round(Math.max(0, p.allocatedCash - fromFree));
  p.lockedCash = round(Math.max(0, p.lockedCash - fromLocked));
  const pos = p.positions.find((x) => x.symbol === sym);
  if (pos) {
    const newQty = pos.quantity + quantity;
    pos.averagePurchasePrice = round((pos.averagePurchasePrice * pos.quantity + cost) / newQty);
    pos.quantity = newQty;
  } else {
    p.positions.push({ symbol: sym, quantity, averagePurchasePrice: round(price) });
  }
  pushTx(p, { symbol: sym, type: "BUY", quantity, price: round(price), totalAmount: round(cost), balanceTransaction: -round(cost), timestamp });
  save();
  return p;
}

export function sell(p: PortfolioRec, symbol: string, quantity: number, price: number, timestamp?: string) {
  const sym = assertSymbol(symbol);
  if (!(quantity > 0)) throw new DemoError(demoText("La cantidad debe ser mayor a cero", "The quantity must be greater than zero"));
  const pos = p.positions.find((x) => x.symbol === sym);
  if (!pos || pos.quantity + 1e-9 < quantity) throw new DemoError(demoText(`No tienes suficientes unidades de ${sym}`, `You don't have enough units of ${sym}`));
  const proceeds = quantity * price;
  pos.quantity = pos.quantity - quantity;
  if (pos.quantity < 1e-9) p.positions = p.positions.filter((x) => x !== pos);
  p.allocatedCash = round(p.allocatedCash + proceeds);
  pushTx(p, { symbol: sym, type: "SELL", quantity, price: round(price), totalAmount: round(proceeds), balanceTransaction: round(proceeds), timestamp });
  save();
  return p;
}

export function buyOwn(portfolioId: string, symbol: string, quantity: number, price: number) {
  return buy(ownPortfolio(portfolioId), symbol, quantity, price);
}

export function sellOwn(portfolioId: string, symbol: string, quantity: number, price: number) {
  return sell(ownPortfolio(portfolioId), symbol, quantity, price);
}

export function createPortfolio(name: string, description?: string | null, isPublic?: boolean | null) {
  const trimmed = name.trim();
  if (!trimmed) throw new DemoError(demoText("El nombre es obligatorio", "The name is required"));
  const s = getState();
  if (myPortfolios().some((p) => p.name.toLowerCase() === trimmed.toLowerCase())) {
    throw new DemoError(demoText("Ya tienes un portafolio con ese nombre", "You already have a portfolio with that name"));
  }
  let slug = slugify(trimmed);
  while (s.portfolios.some((p) => p.shareSlug === slug)) slug = `${slugify(trimmed)}-${Math.floor(Math.random() * 900 + 100)}`;
  const p: PortfolioRec = {
    id: nextId("p"),
    userId: DEMO_USER_ID,
    name: trimmed,
    description: description ?? null,
    allocatedCash: 0,
    lockedCash: 0,
    totalAssigned: 0,
    totalWithdrawn: 0,
    isDefault: myPortfolios().length === 0,
    isPublic: !!isPublic,
    shareSlug: slug,
    createdAt: new Date().toISOString(),
    positions: [],
  };
  s.portfolios.push(p);
  save();
  return p;
}

export function deletePortfolio(id: string) {
  const p = ownPortfolio(id);
  if (p.positions.length > 0) throw new DemoError(demoText("Vende todas las posiciones antes de eliminar el portafolio", "Sell every position before deleting the portfolio"));
  const u = me();
  u.cashBalance = round(u.cashBalance + p.allocatedCash + p.lockedCash);
  const s = getState();
  s.orders.filter((o) => o.portfolioId === id && o.status === "PENDING").forEach((o) => (o.status = "CANCELLED"));
  s.portfolios = s.portfolios.filter((x) => x.id !== id);
  save();
  return true;
}

export function toggleVisibility(id: string, isPublic: boolean) {
  const p = ownPortfolio(id);
  p.isPublic = isPublic;
  save();
  return p;
}

// --- Órdenes límite -------------------------------------------------------
export function createLimitOrder(args: {
  portfolioId: string;
  type: "BUY_LIMIT" | "SELL_LIMIT";
  symbol: string;
  targetPrice: number;
  quantity?: number | null;
  usdAmount?: number | null;
  expiresAt?: string | null;
}) {
  const p = ownPortfolio(args.portfolioId);
  const sym = assertSymbol(args.symbol);
  if (!(args.targetPrice > 0)) throw new DemoError(demoText("Precio objetivo inválido", "Invalid target price"));
  const qty = args.quantity ?? (args.usdAmount ? args.usdAmount / args.targetPrice : 0);
  if (!(qty > 0)) throw new DemoError(demoText("Indica cantidad o monto en USD", "Enter a quantity or a USD amount"));
  const market = getLivePrice(sym);
  let locked = 0;
  if (args.type === "BUY_LIMIT") {
    if (args.targetPrice > market) throw new DemoError(demoText(`El precio límite de compra no puede ser mayor al precio de mercado (${market})`, `A buy limit can't be above the market price (${market})`));
    locked = round(qty * args.targetPrice);
    if (locked > p.allocatedCash + 1e-6) throw new DemoError(demoText("Efectivo insuficiente para reservar la orden", "Not enough cash to reserve the order"));
    p.allocatedCash = round(p.allocatedCash - locked);
    p.lockedCash = round(p.lockedCash + locked);
  } else {
    if (args.targetPrice < market) throw new DemoError(demoText(`El precio límite de venta no puede ser menor al precio de mercado (${market})`, `A sell limit can't be below the market price (${market})`));
    const pos = p.positions.find((x) => x.symbol === sym);
    if (!pos || pos.quantity + 1e-9 < qty) throw new DemoError(demoText(`No tienes suficientes unidades de ${sym}`, `You don't have enough units of ${sym}`));
  }
  const o: OrderRec = {
    id: nextId("o"),
    portfolioId: p.id,
    userId: DEMO_USER_ID,
    type: args.type,
    symbol: sym,
    targetPrice: args.targetPrice,
    quantity: args.quantity ?? round(qty),
    usdAmount: args.usdAmount ?? null,
    status: "PENDING",
    createdAt: new Date().toISOString(),
    expiresAt: args.expiresAt ?? null,
    filledPrice: null,
    filledQuantity: null,
    filledAt: null,
    lockedAmount: locked,
  };
  getState().orders.push(o);
  save();
  return o;
}

export function cancelOrder(orderId: string) {
  const s = getState();
  const o = s.orders.find((x) => x.id === orderId);
  if (!o) throw new DemoError(demoText("Orden no encontrada", "Order not found"));
  if (o.status !== "PENDING") throw new DemoError(demoText("Solo se pueden cancelar órdenes pendientes", "Only pending orders can be cancelled"));
  const p = findPortfolio(o.portfolioId);
  if (o.lockedAmount > 0) {
    p.lockedCash = round(p.lockedCash - o.lockedAmount);
    p.allocatedCash = round(p.allocatedCash + o.lockedAmount);
  }
  o.status = "CANCELLED";
  save();
  return o;
}

/** Simula el order-worker: llena órdenes cuyo precio objetivo se alcanzó y expira las vencidas. */
export function processOrders() {
  const s = getState();
  let changed = false;
  const now = Date.now();
  for (const o of s.orders) {
    if (o.status !== "PENDING") continue;
    if (o.expiresAt && new Date(o.expiresAt).getTime() < now) {
      const p = s.portfolios.find((x) => x.id === o.portfolioId);
      if (p && o.lockedAmount > 0) {
        p.lockedCash = round(p.lockedCash - o.lockedAmount);
        p.allocatedCash = round(p.allocatedCash + o.lockedAmount);
      }
      o.status = "EXPIRED";
      changed = true;
      continue;
    }
    const market = getLivePrice(o.symbol);
    const hit = o.type === "BUY_LIMIT" ? market <= o.targetPrice : market >= o.targetPrice;
    if (!hit) continue;
    const p = s.portfolios.find((x) => x.id === o.portfolioId);
    if (!p || !o.quantity) continue;
    try {
      if (o.type === "BUY_LIMIT") {
        // Se ejecuta al precio de mercado (igual que el worker real); el exceso vuelve a caja libre.
        const cost = o.quantity * market;
        p.lockedCash = round(p.lockedCash - o.lockedAmount);
        p.allocatedCash = round(p.allocatedCash + o.lockedAmount);
        if (cost > p.allocatedCash) continue;
        buy(p, o.symbol, o.quantity, market);
      } else {
        sell(p, o.symbol, o.quantity, market);
      }
      o.status = "FILLED";
      o.filledPrice = market;
      o.filledQuantity = o.quantity;
      o.filledAt = new Date().toISOString();
      changed = true;
    } catch {
      /* la orden sigue pendiente si no se puede ejecutar */
    }
  }
  if (changed) save();
}

export function submitFeedback(category: string, message: string) {
  if (!message.trim()) throw new DemoError(demoText("El mensaje no puede estar vacío", "The message can't be empty"));
  const u = me();
  const f: FeedbackRec = {
    id: nextId("f"),
    userId: u.id,
    username: u.username,
    category,
    message,
    createdAt: new Date().toISOString(),
    read: false,
  };
  getState().feedbacks.push(f);
  save();
  return f;
}

// ---------------------------------------------------------------------------
// Semilla: un usuario con historia creíble + ranking de otros usuarios
// ---------------------------------------------------------------------------
function closeDaysAgo(symbol: string, daysAgo: number) {
  const hist = getDailyHistory(symbol, 365);
  return hist[Math.max(0, hist.length - daysAgo)]?.close ?? getLivePrice(symbol);
}

function tsDaysAgo(daysAgo: number, hour = 15) {
  const d = new Date(Date.now() - daysAgo * DAY_MS);
  d.setHours(hour, 12 + (daysAgo % 40), 0, 0);
  return d.toISOString();
}

/** Textos de ejemplo en el idioma con el que se abre la demo (se fijan al crearla). */
function demoText(es: string, en: string) {
  return getFormatLocale() === "en" ? en : es;
}

function seed(): DemoState {
  const t = demoText;
  state = {
    version: 1,
    seq: 100,
    users: [
      { id: DEMO_USER_ID, username: "demo", email: "demo@capitalfourge.test", cashBalance: 100_000, lockedBalance: 0, language: "es", role: "USER", active: true, createdAt: tsDaysAgo(210), showWelcome: true },
      { id: "u-2", username: "valentina.r", email: "valentina@example.com", cashBalance: 4_200, lockedBalance: 0, language: "es", role: "USER", active: true, createdAt: tsDaysAgo(320), showWelcome: false },
      { id: "u-3", username: "andres_quant", email: "andres@example.com", cashBalance: 12_500, lockedBalance: 0, language: "es", role: "USER", active: true, createdAt: tsDaysAgo(280), showWelcome: false },
      { id: "u-4", username: "laura.inversiones", email: "laura@example.com", cashBalance: 800, lockedBalance: 0, language: "es", role: "USER", active: true, createdAt: tsDaysAgo(190), showWelcome: false },
      { id: "u-5", username: "mateo.btc", email: "mateo@example.com", cashBalance: 15_000, lockedBalance: 0, language: "en", role: "USER", active: false, createdAt: tsDaysAgo(150), showWelcome: false },
      { id: "u-6", username: "camila_value", email: "camila@example.com", cashBalance: 2_300, lockedBalance: 0, language: "es", role: "USER", active: true, createdAt: tsDaysAgo(95), showWelcome: false },
    ],
    portfolios: [],
    transactions: [],
    orders: [],
    feedbacks: [
      { id: "f-1", userId: "u-3", username: "andres_quant", category: "SUGERENCIA", message: "Sería genial poder comparar dos portafolios en el mismo gráfico.", createdAt: tsDaysAgo(6), read: false },
      { id: "f-2", userId: "u-4", username: "laura.inversiones", category: "QUEJA", message: "El gráfico de BTC tardó en cargar esta mañana.", createdAt: tsDaysAgo(2), read: true },
    ],
  };

  const u = me();

  type Plan = { name: string; description: string; isPublic: boolean; startDaysAgo: number; cash: number; buys: [string, number, number][] };
  const plans: Plan[] = [
    {
      name: t("Crecimiento Tecnológico", "Tech Growth"),
      description: t("Grandes tecnológicas con foco en IA y nube. Horizonte de 5 años.", "Big Tech with a focus on AI and cloud. 5-year horizon."),
      isPublic: true,
      startDaysAgo: 180,
      cash: 40_000,
      buys: [["NVDA", 70, 175], ["MSFT", 20, 170], ["AAPL", 35, 150], ["META", 10, 120], ["QQQ", 12, 90], ["NVDA", 30, 45]],
    },
    {
      name: t("Cripto Satélite", "Crypto Satellite"),
      description: t("Asignación táctica a criptoactivos, máximo 15% del patrimonio.", "Tactical crypto allocation, capped at 15% of net worth."),
      isPublic: false,
      startDaysAgo: 140,
      cash: 15_000,
      buys: [["BTC-USD", 0.08, 138], ["ETH-USD", 1.5, 110], ["SOL-USD", 12, 60]],
    },
    {
      name: t("Dividendos Colombia", "Colombia Dividends"),
      description: t("Renta por dividendos con exposición a Colombia y defensivas de EE. UU.", "Dividend income with Colombian exposure and US defensives."),
      isPublic: true,
      startDaysAgo: 120,
      cash: 25_000,
      buys: [["EC", 600, 115], ["CIB", 120, 100], ["KO", 70, 80], ["JPM", 18, 60], ["GC=F", 1, 30]],
    },
  ];

  for (const plan of plans) {
    const p = createPortfolio(plan.name, plan.description, plan.isPublic);
    p.createdAt = tsDaysAgo(plan.startDaysAgo, 9);
    assignCash(p.id, plan.cash, tsDaysAgo(plan.startDaysAgo, 10));
    for (const [sym, qty, daysAgo] of plan.buys) {
      const price = closeDaysAgo(sym, daysAgo);
      // La serie es aleatoria: si no alcanza la caja, compramos lo que se pueda.
      const affordable = Math.min(qty, (p.allocatedCash * 0.98) / price);
      if (affordable > 0) buy(p, sym, round(affordable), price, tsDaysAgo(daysAgo));
    }
  }
  // Una toma de ganancias para que haya ventas en el historial.
  const tech = myPortfolios()[0];
  try {
    sell(tech, "AAPL", 10, closeDaysAgo("AAPL", 20), tsDaysAgo(20));
  } catch {
    /* sin unidades suficientes en esta semilla */
  }

  // Órdenes límite pendientes (lejos del mercado para que no se llenen solas).
  const crypto = myPortfolios()[1];
  const seedOrder = (args: Parameters<typeof createLimitOrder>[0]) => {
    try {
      createLimitOrder(args);
    } catch {
      /* la semilla no tenía caja o unidades suficientes */
    }
  };
  seedOrder({ portfolioId: crypto.id, type: "BUY_LIMIT", symbol: "BTC-USD", targetPrice: round(getLivePrice("BTC-USD") * 0.88), quantity: 0.005 });
  seedOrder({ portfolioId: tech.id, type: "BUY_LIMIT", symbol: "AAPL", targetPrice: round(getLivePrice("AAPL") * 0.93), quantity: 5 });
  seedOrder({ portfolioId: tech.id, type: "SELL_LIMIT", symbol: "NVDA", targetPrice: round(getLivePrice("NVDA") * 1.18), quantity: 20 });

  // Ranking: portafolios públicos de otros usuarios.
  const others: [string, string, string, [string, number][]][] = [
    ["u-2", t("Momentum IA", "AI Momentum"), t("Rotación mensual en líderes de semiconductores.", "Monthly rotation into semiconductor leaders."), [["NVDA", 120], ["TSLA", 15]]],
    ["u-3", t("Cuantitativo Balanceado", "Balanced Quant"), t("Señales de media móvil sobre ETFs.", "Moving-average signals on ETFs."), [["SPY", 20], ["QQQ", 10], ["GC=F", 2]]],
    ["u-4", t("Petróleo y Bancos", "Oil & Banks"), t("Valor en Latinoamérica.", "Latin American value."), [["EC", 1500], ["CIB", 200], ["CL=F", 40]]],
    ["u-5", "HODL", t("Solo Bitcoin y Ethereum.", "Bitcoin and Ethereum only."), [["BTC-USD", 0.3], ["ETH-USD", 3]]],
    ["u-6", t("Defensivo Dividendos", "Defensive Dividends"), t("Consumo básico y banca.", "Consumer staples and banks."), [["KO", 150], ["JPM", 25]]],
  ];
  const s = state;
  others.forEach(([userId, name, description, holdings], i) => {
    const daysAgo = 160 - i * 15;
    const cost = holdings.reduce((sum, [sym, q]) => sum + q * closeDaysAgo(sym, daysAgo), 0);
    s.portfolios.push({
      id: `p-other-${i + 1}`,
      userId,
      name,
      description,
      allocatedCash: round(cost * 0.05),
      lockedCash: 0,
      totalAssigned: round(cost * 1.05),
      totalWithdrawn: 0,
      isDefault: true,
      isPublic: true,
      shareSlug: slugify(name),
      createdAt: tsDaysAgo(daysAgo),
      positions: holdings.map(([symbol, quantity]) => ({ symbol, quantity, averagePurchasePrice: closeDaysAgo(symbol, daysAgo) })),
    });
  });

  u.showWelcome = true;
  return state;
}

export function allAssets() {
  return MOCK_ASSETS;
}
