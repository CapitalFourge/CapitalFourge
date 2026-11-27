// Mercado simulado para el modo demo.
// Los precios son deterministas por símbolo (misma semilla => misma serie) y
// se mueven suavemente con el reloj, así el polling del front ve cambios reales.

export type AssetCategory = "STOCK" | "CRYPTO" | "FOREX" | "COMMODITY" | "ETF";

export interface MockAsset {
  symbol: string;
  name: string;
  category: AssetCategory;
  basePrice: number;
  /** volatilidad diaria aproximada (0.02 = 2%) */
  vol: number;
  /** deriva anual aproximada */
  drift: number;
  sector?: string;
  industry?: string;
  marketCap?: number;
  peRatio?: number;
  dividendYield?: number;
  beta?: number;
  description: string;
  website?: string;
}

export const MOCK_ASSETS: MockAsset[] = [
  { symbol: "AAPL", name: "Apple Inc.", category: "STOCK", basePrice: 228, vol: 0.016, drift: 0.18, sector: "Technology", industry: "Consumer Electronics", marketCap: 3.45e12, peRatio: 33.4, dividendYield: 0.0044, beta: 1.21, description: "Diseña y vende iPhone, Mac, iPad, wearables y servicios digitales.", website: "https://apple.com" },
  { symbol: "MSFT", name: "Microsoft Corp.", category: "STOCK", basePrice: 431, vol: 0.015, drift: 0.2, sector: "Technology", industry: "Software", marketCap: 3.2e12, peRatio: 35.1, dividendYield: 0.0072, beta: 0.9, description: "Software, nube Azure, productividad y videojuegos.", website: "https://microsoft.com" },
  { symbol: "NVDA", name: "NVIDIA Corp.", category: "STOCK", basePrice: 138, vol: 0.031, drift: 0.55, sector: "Technology", industry: "Semiconductors", marketCap: 3.38e12, peRatio: 54.2, dividendYield: 0.0003, beta: 1.68, description: "GPUs para centros de datos, IA, videojuegos y automoción.", website: "https://nvidia.com" },
  { symbol: "TSLA", name: "Tesla Inc.", category: "STOCK", basePrice: 342, vol: 0.038, drift: 0.12, sector: "Consumer Cyclical", industry: "Auto Manufacturers", marketCap: 1.09e12, peRatio: 94.7, beta: 2.3, description: "Vehículos eléctricos, baterías y energía solar.", website: "https://tesla.com" },
  { symbol: "AMZN", name: "Amazon.com Inc.", category: "STOCK", basePrice: 207, vol: 0.019, drift: 0.22, sector: "Consumer Cyclical", industry: "Internet Retail", marketCap: 2.18e12, peRatio: 44.3, beta: 1.15, description: "Comercio electrónico, AWS y publicidad digital.", website: "https://amazon.com" },
  { symbol: "GOOGL", name: "Alphabet Inc.", category: "STOCK", basePrice: 176, vol: 0.018, drift: 0.19, sector: "Communication Services", industry: "Internet Content", marketCap: 2.16e12, peRatio: 23.6, dividendYield: 0.0046, beta: 1.03, description: "Búsqueda, YouTube, Android y Google Cloud.", website: "https://abc.xyz" },
  { symbol: "META", name: "Meta Platforms", category: "STOCK", basePrice: 589, vol: 0.024, drift: 0.3, sector: "Communication Services", industry: "Internet Content", marketCap: 1.49e12, peRatio: 27.8, dividendYield: 0.0034, beta: 1.22, description: "Facebook, Instagram, WhatsApp y realidad virtual.", website: "https://meta.com" },
  { symbol: "JPM", name: "JPMorgan Chase", category: "STOCK", basePrice: 247, vol: 0.013, drift: 0.14, sector: "Financial Services", industry: "Banks", marketCap: 6.9e11, peRatio: 13.5, dividendYield: 0.02, beta: 1.08, description: "Banca de inversión, consumo y gestión de activos.", website: "https://jpmorganchase.com" },
  { symbol: "KO", name: "Coca-Cola Co.", category: "STOCK", basePrice: 63.5, vol: 0.009, drift: 0.05, sector: "Consumer Defensive", industry: "Beverages", marketCap: 2.74e11, peRatio: 25.4, dividendYield: 0.031, beta: 0.6, description: "Bebidas no alcohólicas con presencia global.", website: "https://coca-colacompany.com" },
  { symbol: "EC", name: "Ecopetrol S.A.", category: "STOCK", basePrice: 8.12, vol: 0.022, drift: -0.05, sector: "Energy", industry: "Oil & Gas Integrated", marketCap: 1.67e10, peRatio: 5.1, dividendYield: 0.158, beta: 1.05, description: "Petrolera integrada colombiana: exploración, refinación y transporte.", website: "https://ecopetrol.com.co" },
  { symbol: "CIB", name: "Bancolombia S.A.", category: "STOCK", basePrice: 33.4, vol: 0.017, drift: 0.08, sector: "Financial Services", industry: "Banks", marketCap: 8.0e9, peRatio: 6.4, dividendYield: 0.104, beta: 0.95, description: "Mayor grupo bancario de Colombia.", website: "https://bancolombia.com" },
  { symbol: "SPY", name: "SPDR S&P 500 ETF", category: "ETF", basePrice: 598, vol: 0.009, drift: 0.11, sector: "ETF", industry: "Large Blend", marketCap: 5.9e11, dividendYield: 0.012, beta: 1, description: "Replica el índice S&P 500 de las 500 mayores empresas de EE. UU." },
  { symbol: "QQQ", name: "Invesco QQQ Trust", category: "ETF", basePrice: 509, vol: 0.012, drift: 0.15, sector: "ETF", industry: "Large Growth", marketCap: 3.1e11, dividendYield: 0.006, beta: 1.15, description: "Replica el Nasdaq-100, sesgado a tecnología." },
  { symbol: "BTC-USD", name: "Bitcoin", category: "CRYPTO", basePrice: 94800, vol: 0.034, drift: 0.6, marketCap: 1.87e12, description: "Primera criptomoneda descentralizada, oferta máxima de 21 millones." },
  { symbol: "ETH-USD", name: "Ethereum", category: "CRYPTO", basePrice: 3380, vol: 0.041, drift: 0.35, marketCap: 4.07e11, description: "Plataforma de contratos inteligentes y finanzas descentralizadas." },
  { symbol: "SOL-USD", name: "Solana", category: "CRYPTO", basePrice: 238, vol: 0.055, drift: 0.8, marketCap: 1.13e11, description: "Blockchain de alto rendimiento para aplicaciones y pagos." },
  { symbol: "ADA-USD", name: "Cardano", category: "CRYPTO", basePrice: 1.02, vol: 0.06, drift: 0.2, marketCap: 3.6e10, description: "Blockchain proof-of-stake con enfoque académico." },
  { symbol: "EURUSD=X", name: "EUR / USD", category: "FOREX", basePrice: 1.0542, vol: 0.004, drift: -0.02, description: "Euro frente al dólar estadounidense." },
  { symbol: "USDCOP=X", name: "USD / COP", category: "FOREX", basePrice: 4385, vol: 0.007, drift: 0.04, description: "Dólar estadounidense frente al peso colombiano." },
  { symbol: "GC=F", name: "Oro (futuros)", category: "COMMODITY", basePrice: 2652, vol: 0.011, drift: 0.22, description: "Futuros de oro, refugio clásico frente a la inflación." },
  { symbol: "CL=F", name: "Petróleo WTI", category: "COMMODITY", basePrice: 68.7, vol: 0.021, drift: -0.08, description: "Futuros de crudo West Texas Intermediate." },
];

const DAY_MS = 86_400_000;

// --- RNG determinista ----------------------------------------------------
function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rand: () => number) {
  const u = Math.max(rand(), 1e-9);
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export interface Candle {
  timestamp: string;
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

const historyCache = new Map<string, { day: number; candles: Candle[] }>();

/** Serie diaria de `days` velas que termina en el precio de cierre de "ayer". */
export function getDailyHistory(symbol: string, days = 365): Candle[] {
  const asset = findAsset(symbol);
  if (!asset) return [];
  const today = Math.floor(Date.now() / DAY_MS);
  const cached = historyCache.get(symbol);
  if (cached && cached.day === today && cached.candles.length >= days) {
    return cached.candles.slice(-days);
  }

  const total = Math.max(days, 400);
  const rand = mulberry32(hashString(symbol));
  const dailyDrift = asset.drift / 365;
  // Generamos log-retornos y luego los anclamos para que el último cierre ~ basePrice.
  const rets: number[] = [];
  for (let i = 0; i < total; i++) rets.push(dailyDrift + asset.vol * gaussian(rand));
  const cumulative = rets.reduce((a, b) => a + b, 0);
  let price = asset.basePrice / Math.exp(cumulative);

  const candles: Candle[] = [];
  const baseVolume = asset.category === "CRYPTO" ? 2.5e10 / asset.basePrice : asset.category === "FOREX" ? 1e6 : 4.5e9 / asset.basePrice;
  for (let i = 0; i < total; i++) {
    const open = price;
    const close = open * Math.exp(rets[i]);
    const wick = asset.vol * 0.6;
    const high = Math.max(open, close) * (1 + Math.abs(gaussian(rand)) * wick);
    const low = Math.min(open, close) * (1 - Math.abs(gaussian(rand)) * wick);
    const dayIndex = today - (total - i);
    const ts = new Date(dayIndex * DAY_MS + 21 * 3_600_000);
    candles.push({
      timestamp: ts.toISOString(),
      date: ts.toISOString().slice(0, 10),
      open: round(open),
      high: round(high),
      low: round(low),
      close: round(close),
      volume: Math.round(baseVolume * (0.6 + rand() * 0.9) * (1 + Math.abs(rets[i]) * 20)),
    });
    price = close;
  }
  historyCache.set(symbol, { day: today, candles });
  return candles.slice(-days);
}

/** Precio "en vivo": cierre de ayer + un paseo intradía suave dependiente de la hora. */
export function getLivePrice(symbol: string): number {
  const asset = findAsset(symbol);
  if (!asset) return 0;
  const hist = getDailyHistory(symbol, 2);
  const prevClose = hist[hist.length - 1]?.close ?? asset.basePrice;
  const now = Date.now();
  const minuteOfDay = (now % DAY_MS) / 60_000;
  const seed = hashString(symbol + Math.floor(now / DAY_MS));
  // Suma de senos con fases deterministas => movimiento continuo, sin saltos.
  const r = mulberry32(seed);
  let wave = 0;
  for (let k = 1; k <= 4; k++) {
    wave += Math.sin((minuteOfDay / (37 * k)) + r() * 6.28) / k;
  }
  const dayBias = gaussian(mulberry32(seed + 7)) * 0.9;
  const move = asset.vol * (dayBias + wave * 0.35);
  return round(prevClose * Math.exp(move));
}

export function getPreviousClose(symbol: string): number {
  const hist = getDailyHistory(symbol, 2);
  return hist[hist.length - 1]?.close ?? 0;
}

export function getQuote(symbol: string) {
  const asset = findAsset(symbol);
  if (!asset) return null;
  const price = getLivePrice(symbol);
  const prev = getPreviousClose(symbol);
  const change = price - prev;
  const year = getDailyHistory(symbol, 252);
  const closes = year.map((c) => c.close);
  const last = year[year.length - 1];
  return {
    asset,
    price,
    prevClose: prev,
    change: round(change),
    changePercent: prev ? (change / prev) * 100 : 0,
    volume: last?.volume ?? 0,
    week52High: Math.max(...closes, price),
    week52Low: Math.min(...closes, price),
  };
}

export function findAsset(symbol: string): MockAsset | undefined {
  const s = symbol.toUpperCase();
  return MOCK_ASSETS.find((a) => a.symbol === s);
}

export function round(n: number) {
  if (Math.abs(n) >= 1000) return Math.round(n * 100) / 100;
  if (Math.abs(n) >= 1) return Math.round(n * 10000) / 10000;
  return Math.round(n * 1e6) / 1e6;
}
