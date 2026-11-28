// Resolvers del modo demo: implementan el esquema GraphQL del backend sobre el store local.

import { MOCK_ASSETS, findAsset, getDailyHistory, getLivePrice, getQuote, round } from "./market";
import * as store from "./store";
import type { OrderRec, PortfolioRec, TxRec, UserRec } from "./store";

type Args = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

// ---------------------------------------------------------------------------
// Vistas (objetos que graphql-js recorre)
// ---------------------------------------------------------------------------
function userView(u: UserRec) {
  return { ...u };
}

function txView(t: TxRec) {
  const p = store.getState().portfolios.find((x) => x.id === t.portfolioId);
  return { ...t, portfolioName: p?.name ?? null };
}

function orderView(o: OrderRec) {
  const p = store.getState().portfolios.find((x) => x.id === o.portfolioId);
  return { ...o, portfolioName: p?.name ?? null };
}

function portfolioView(p: PortfolioRec) {
  return {
    id: p.id,
    name: p.name,
    description: p.description,
    userId: p.userId,
    currency: "USD",
    isDefault: p.isDefault,
    isPublic: p.isPublic,
    shareSlug: p.shareSlug,
    createdAt: p.createdAt,
    allocatedCash: round(p.allocatedCash),
    lockedCash: round(p.lockedCash),
    totalAssigned: round(p.totalAssigned),
    totalWithdrawn: round(p.totalWithdrawn),
    positionsValue: () => round(store.positionsValue(p)),
    totalValue: () => round(store.totalValue(p)),
    performance: () => Math.round(store.performance(p) * 100) / 100,
    positions: () =>
      p.positions.map((pos) => ({
        id: `${p.id}:${pos.symbol}`,
        symbol: pos.symbol,
        quantity: pos.quantity,
        averagePurchasePrice: pos.averagePurchasePrice,
        currentPrice: getLivePrice(pos.symbol),
      })),
    transactions: () =>
      store
        .getState()
        .transactions.filter((t) => t.portfolioId === p.id)
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
        .map(txView),
    ordersByPortfolio: () => ordersFor(p.id),
  };
}

function ordersFor(portfolioId: string) {
  return store
    .getState()
    .orders.filter((o) => o.portfolioId === portfolioId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(orderView);
}

function assetView(symbol: string) {
  const q = getQuote(symbol);
  if (!q) return null;
  const a = q.asset;
  return {
    symbol: a.symbol,
    name: a.name,
    category: a.category,
    description: a.description,
    website: a.website ?? null,
    logo: null,
    sector: a.sector ?? null,
    industry: a.industry ?? null,
    marketCap: a.marketCap ? round((a.marketCap * q.price) / a.basePrice) : null,
    peRatio: a.peRatio ? round((a.peRatio * q.price) / a.basePrice) : null,
    dividendYield: a.dividendYield ?? null,
    beta: a.beta ?? null,
    week52High: q.week52High,
    week52Low: q.week52Low,
    price: q.price,
    change24h: q.change,
    changePercent24h: q.changePercent,
    volume24h: q.volume,
  };
}

function moverView(symbol: string) {
  const q = getQuote(symbol)!;
  return {
    symbol,
    name: q.asset.name,
    price: q.price,
    changePercent: Math.round(q.changePercent * 100) / 100,
    changeValue: q.change,
    volume: q.volume,
    changePercent24h: Math.round(q.changePercent * 100) / 100,
    change24h: q.change,
    volume24h: q.volume,
  };
}

const TYPENAME_BY_CATEGORY: Record<string, string> = {
  STOCK: "StockPricePoint",
  ETF: "StockPricePoint",
  CRYPTO: "CryptoPricePoint",
  COMMODITY: "CommodityPricePoint",
  FOREX: "ForexPricePoint",
};

function priceHistory(symbol: string, days: number) {
  const asset = findAsset(symbol);
  if (!asset) return [];
  const candles = getDailyHistory(asset.symbol, days);
  const __typename = TYPENAME_BY_CATEGORY[asset.category];
  return candles.map((c, i) => {
    const k = c.close / asset.basePrice;
    const base = { __typename, ...c, marketCap: asset.marketCap ? round(asset.marketCap * k) : null };
    if (__typename === "StockPricePoint") {
      const pe = asset.peRatio ?? 20;
      return {
        ...base,
        trailingPe: round(pe * k),
        forwardPe: round(pe * k * 0.86),
        pegRatio: round(1.1 + Math.sin(i / 40) * 0.3),
        priceToBook: round(6 * k),
        priceToSales: round(7.5 * k),
        enterpriseToEbitda: round(18 * k),
        profitMargins: 0.24,
        operatingMargins: 0.3,
        returnOnEquity: 0.42,
        returnOnAssets: 0.18,
        debtToEquity: 0.6,
        currentRatio: 1.3,
        quickRatio: 1.1,
        dividendYield: asset.dividendYield ? round(asset.dividendYield / k) : null,
        freeCashFlow: asset.marketCap ? round(asset.marketCap * 0.035) : null,
      };
    }
    if (__typename === "CryptoPricePoint") {
      const supply = asset.marketCap ? asset.marketCap / asset.basePrice : 1e8;
      return {
        ...base,
        circulatingSupply: round(supply),
        totalSupply: round(supply * 1.05),
        maxSupply: asset.symbol === "BTC-USD" ? 21_000_000 : null,
        inflationRate: 0.012,
        fdv: round(c.close * supply * 1.05),
        activeAddresses: Math.round(800_000 + Math.sin(i / 9) * 120_000),
        transactionVolume: round(c.volume * c.close * 0.4),
        transactionCount: Math.round(400_000 + Math.cos(i / 7) * 60_000),
        feesGenerated: round(c.volume * 0.0004),
        tvl: round(c.close * supply * 0.08),
        hashRate: asset.symbol === "BTC-USD" ? round(650 + i * 0.4) : null,
        stakingRatio: asset.symbol === "BTC-USD" ? null : 0.28,
        nakamotoCoefficient: 12,
        orderBookDepth: round(c.volume * 0.02),
        developerActivity: Math.round(70 + Math.sin(i / 15) * 15),
        userGrowth: 0.02,
        revenue: round(c.volume * 0.0004 * c.close),
        priceToFeesRatio: round(120 * k),
        bitcoinDominance: 0.56,
        fearGreedIndex: Math.round(50 + Math.sin(i / 11) * 30),
      };
    }
    if (__typename === "CommodityPricePoint") {
      return {
        ...base,
        inventoryLevels: round(420 + Math.sin(i / 20) * 30),
        costOfProduction: round(asset.basePrice * 0.62),
        allInSustainingCost: round(asset.basePrice * 0.7),
        reserveReplacementRatio: 1.05,
        contangoBackwardation: round(Math.sin(i / 30) * 0.02),
        dollarIndexExposure: -0.4,
        inflationCorrelation: 0.35,
        opecSpareCapacity: asset.symbol === "CL=F" ? 4.2 : null,
        chineseDemandIndex: round(100 + Math.sin(i / 25) * 6),
        weatherIndex: null,
      };
    }
    return base;
  });
}

/** Igual que el backend: las operaciones de administración solo para rol ADMIN. */
function requireAdmin() {
  if (store.me().role !== "ADMIN") throw new store.DemoError("Acceso denegado: se requiere rol de administrador");
}

// ---------------------------------------------------------------------------
// Root resolvers
// ---------------------------------------------------------------------------
export const rootValue = {
  // --- Query ---
  me: () => userView(store.me()),
  portfolio: ({ id }: Args) => {
    const p = store.getState().portfolios.find((x) => x.id === id);
    return p ? portfolioView(p) : null;
  },
  portfolioByName: ({ name }: Args) => {
    const p = store.myPortfolios().find((x) => x.name === name);
    return p ? portfolioView(p) : null;
  },
  portfolioBySlug: ({ slug }: Args) => {
    const p = store.getState().portfolios.find((x) => x.shareSlug === slug && x.userId === store.DEMO_USER_ID);
    return p ? portfolioView(p) : null;
  },
  sharedPortfolio: ({ slug }: Args) => {
    const p = store.getState().portfolios.find((x) => x.shareSlug === slug && x.isPublic);
    return p ? portfolioView(p) : null;
  },
  leaderboard: () =>
    store
      .getState()
      .portfolios.filter((p) => p.isPublic)
      .sort((a, b) => store.performance(b) - store.performance(a))
      .map(portfolioView),
  portfolios: ({ limit }: Args) => {
    const list = store.myPortfolios().map(portfolioView);
    return limit ? list.slice(0, limit) : list;
  },
  portfoliosByIds: ({ ids }: Args) =>
    store
      .getState()
      .portfolios.filter((p) => ids.includes(p.id))
      .map(portfolioView),
  assetMovers: ({ limit }: Args) => {
    const n = limit ?? 10;
    const quotes = MOCK_ASSETS.map((a) => getQuote(a.symbol)!);
    const by = (fn: (a: (typeof quotes)[number], b: (typeof quotes)[number]) => number) =>
      [...quotes].sort(fn).slice(0, n).map((q) => moverView(q.asset.symbol));
    return {
      topGainers: by((a, b) => b.changePercent - a.changePercent).filter((m) => m.changePercent > 0),
      topLosers: by((a, b) => a.changePercent - b.changePercent).filter((m) => m.changePercent < 0),
      mostTraded: by((a, b) => b.volume * b.price - a.volume * a.price),
    };
  },
  assets: () => MOCK_ASSETS.map((a) => assetView(a.symbol)),
  assetsByCategory: ({ category }: Args) => {
    // El front envía STOCKS/COMMODITIES; el catálogo usa singular. Aceptamos ambos.
    const alias: Record<string, string[]> = { STOCKS: ["STOCK", "ETF"], STOCK: ["STOCK", "ETF"], COMMODITIES: ["COMMODITY"], COMMODITY: ["COMMODITY"], CRYPTO: ["CRYPTO"], FOREX: ["FOREX"] };
    const wanted = category && category !== "ALL" ? alias[String(category).toUpperCase()] ?? [String(category).toUpperCase()] : null;
    return MOCK_ASSETS.filter((a) => !wanted || wanted.includes(a.category)).map((a) => assetView(a.symbol));
  },
  assetCategories: () => Array.from(new Set(MOCK_ASSETS.map((a) => a.category))),
  searchSymbols: ({ query, limit }: Args) => {
    const q = String(query).trim().toLowerCase();
    if (!q) return [];
    return MOCK_ASSETS.filter((a) => a.symbol.toLowerCase().includes(q) || a.name.toLowerCase().includes(q))
      .slice(0, limit ?? 10)
      .map((a) => assetView(a.symbol));
  },
  myFeedbacks: () => store.getState().feedbacks.filter((f) => f.userId === store.DEMO_USER_ID),
  adminUsers: () => {
    requireAdmin();
    return store.getState().users.map(userView);
  },
  asset: ({ symbol }: Args) => assetView(symbol),
  priceHistory: ({ symbol, days, range }: Args) => {
    const rangeDays: Record<string, number> = { "1M": 30, "3M": 90, "6M": 180, "1Y": 365, "5Y": 365 };
    return priceHistory(symbol, days ?? rangeDays[range] ?? 365);
  },
  ordersByPortfolio: ({ portfolioId }: Args) => ordersFor(portfolioId),
  pendingLimitOrders: () =>
    store
      .getState()
      .orders.filter((o) => o.status === "PENDING" && o.userId === store.DEMO_USER_ID)
      .map(orderView),
  internalPendingLimitOrders: () => [],
  transactions: ({ startDate, endDate, page, size }: Args) => {
    const mine = new Set(store.myPortfolios().map((p) => p.id));
    const start = startDate ? new Date(startDate).getTime() : -Infinity;
    const end = endDate ? new Date(endDate).getTime() + 86_399_999 : Infinity;
    const all = store
      .getState()
      .transactions.filter((t) => mine.has(t.portfolioId))
      .filter((t) => {
        const ts = new Date(t.timestamp).getTime();
        return ts >= start && ts <= end;
      })
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    const pageSize = size ?? 200;
    const pageNum = page ?? 0;
    return {
      content: all.slice(pageNum * pageSize, pageNum * pageSize + pageSize).map(txView),
      totalElements: all.length,
      totalPages: Math.max(1, Math.ceil(all.length / pageSize)),
      number: pageNum,
    };
  },

  // --- Mutation ---
  login: () => ({ token: makeDemoToken(), refreshToken: "demo-refresh", user: userView(store.me()) }),
  updateProfile: ({ username, email, language }: Args) => {
    const u = store.me();
    if (username) u.username = username;
    if (email) u.email = email;
    if (language) u.language = language;
    store.save();
    return userView(u);
  },
  changePassword: ({ newPassword }: Args) => {
    if (!newPassword || String(newPassword).length < 8) throw new store.DemoError("La nueva contraseña debe tener al menos 8 caracteres");
    return true;
  },
  repairMyBalance: () => true,
  repairBalance: () => true,
  createPortfolio: ({ name, description, isPublic }: Args) => portfolioView(store.createPortfolio(name, description, isPublic)),
  buyAsset: ({ portfolioId, symbol, quantity, price }: Args) => portfolioView(store.buyOwn(portfolioId, symbol, quantity, price)),
  sellAsset: ({ portfolioId, symbol, quantity, price }: Args) => portfolioView(store.sellOwn(portfolioId, symbol, quantity, price)),
  buyAssetByUSD: ({ portfolioId, symbol, usdAmount, price }: Args) =>
    portfolioView(store.buyOwn(portfolioId, symbol, usdAmount / price, price)),
  sellAssetByUSD: ({ portfolioId, symbol, usdAmount, price }: Args) =>
    portfolioView(store.sellOwn(portfolioId, symbol, usdAmount / price, price)),
  assignCash: ({ portfolioId, amount }: Args) => portfolioView(store.assignCash(portfolioId, amount)),
  withdrawAssignedCash: ({ portfolioId, amount }: Args) => portfolioView(store.withdrawAssignedCash(portfolioId, amount)),
  deposit: ({ amount }: Args) => userView(store.deposit(amount)),
  withdraw: ({ amount }: Args) => userView(store.withdraw(amount)),
  deletePortfolio: ({ id }: Args) => store.deletePortfolio(id),
  toggleVisibility: ({ portfolioId, isPublic }: Args) => portfolioView(store.toggleVisibility(portfolioId, isPublic)),
  adminSetRole: ({ userId, role }: Args) => {
    requireAdmin();
    const u = store.getState().users.find((x) => x.id === userId);
    if (!u) throw new store.DemoError("Usuario no encontrado");
    u.role = role;
    store.save();
    return userView(u);
  },
  adminDeactivateUser: ({ userId }: Args) => {
    requireAdmin();
    const u = store.getState().users.find((x) => x.id === userId);
    if (!u) throw new store.DemoError("Usuario no encontrado");
    u.active = false;
    store.save();
    return true;
  },
  dismissWelcome: () => {
    const u = store.me();
    u.showWelcome = false;
    store.save();
    return userView(u);
  },
  createLimitOrder: (args: Args) => orderView(store.createLimitOrder(args as Parameters<typeof store.createLimitOrder>[0])),
  cancelOrder: ({ orderId }: Args) => orderView(store.cancelOrder(orderId)),
  fillLimitOrder: () => null,
  expireLimitOrder: () => null,
  submitFeedback: ({ category, message }: Args) => store.submitFeedback(category, message),
};

// ---------------------------------------------------------------------------
// Token falso con forma de JWT (AuthContext decodifica el payload para programar el refresh)
// ---------------------------------------------------------------------------
export function makeDemoToken() {
  const enc = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, "");
  const exp = Math.floor(Date.now() / 1000) + 7 * 24 * 3600;
  return `${enc({ alg: "none", typ: "JWT" })}.${enc({ sub: store.DEMO_USER_ID, exp, demo: true })}.demo`;
}

export function restUser() {
  const u = store.me();
  return { ...u, lastLoginAt: new Date().toISOString(), version: 1, admin: u.role === "ADMIN" };
}
