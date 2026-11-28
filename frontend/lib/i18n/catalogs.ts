// Versiones en inglés de los catálogos educativos (indicadores técnicos y métricas fundamentales).
// El catálogo en español sigue siendo la fuente; aquí solo se superponen los textos por id.

import type { IndicatorDefinition } from "@/lib/indicator-catalog";
import type { FundamentalMetricDefinition } from "@/lib/fundamental-metric-catalog";
import type { Locale } from "@/lib/i18n/locale";

const INDICATOR_CATEGORY_EN: Record<string, string> = { Tendencia: "Trend", Momentum: "Momentum", Volatilidad: "Volatility", Volumen: "Volume" };

const INDICATORS_EN: Record<string, Pick<IndicatorDefinition, "shortDescription" | "usage" | "examples">> = {
  sma: {
    shortDescription: "Simple Moving Average: the average of recent prices to show direction.",
    usage: "Great for spotting the main trend direction while filtering out market noise.",
    examples: "Example: if a stock's price crosses above its SMA, it can be a buy signal. The 200 SMA in crypto shows the long-term trend. Combine SMA 9 and SMA 24 for earlier signals.",
  },
  ema: {
    shortDescription: "Exponential Moving Average: gives more weight to the most recent prices.",
    usage: "Reacts faster to changes; useful for following trends in volatile assets.",
    examples: "Example: EMA 9 in forex tracks every move closely. Use EMA 21 as dynamic support. When EMA 9 crosses above EMA 21, it's an early bullish signal.",
  },
  wma: {
    shortDescription: "Weighted Moving Average: gives recent prices more importance.",
    usage: "A middle ground between SMA (slow) and EMA (fast): filters noise without overreacting.",
    examples: "Example: WMA 10 is a middle point. WMA 15 + WMA 30 confirm medium-term trends. Reacts faster than SMA but slower than EMA.",
  },
  rsi: {
    shortDescription: "Relative Strength Index: measures price strength from 0 to 100.",
    usage: "High values = overbought, low values = oversold. Helps spot buy and sell signals.",
    examples: "Example: low RSI (e.g. 25) + price at support = possible buy. High RSI (e.g. 80) = consider taking profits. Divergence: RSI rises while price falls, a warning of a turn.",
  },
  macd: {
    shortDescription: "Indicator built on two moving averages: crossovers generate entry signals.",
    usage: "The histogram confirms the strength of a move. Crossovers with the signal line are entries.",
    examples: "Example: MACD above the signal = bullish momentum. A shrinking histogram = weakness. Great for following indices like SPY.",
  },
  stochastic: {
    shortDescription: "Compares the current close with the recent price range.",
    usage: "Flags extreme conditions. Low values = possible buy, high values = possible sell.",
    examples: "Example: low Stochastic + bullish crossovers = entry in oversold territory. High Stochastic + bearish crossovers = take profits. Works well on 1-hour charts.",
  },
  roc: {
    shortDescription: "Rate of Change: measures the percentage change in price.",
    usage: "Detects momentum shifts before they show up in price.",
    examples: "Example: strong positive ROC (e.g. 15%) = bullish momentum. Negative ROC at resistance = divergence. ROC 25 shows the trend over 25 sessions.",
  },
  bollinger: {
    shortDescription: "Bands around price based on standard deviation.",
    usage: "Narrow bands = a strong move is coming. Expansion = higher volatility.",
    examples: "Example: price touching the lower band + low RSI = oversold entry. Very wide bands = high volatility. Use 20-period bands.",
  },
  obv: {
    shortDescription: "On-Balance Volume: accumulates volume based on price direction.",
    usage: "Confirms trends with real money flow. Divergences anticipate turns.",
    examples: "Example: OBV rising with price = strong trend. Divergence: OBV falling while price rises, a warning. Great for confirming breakouts.",
  },
};

const SECTION_EN: Record<string, string> = {
  Actividad: "Activity",
  Valoracion: "Valuation",
  Rentabilidad: "Profitability",
  Solidez: "Financial strength",
  "Retorno al accionista": "Shareholder returns",
  Tokenomics: "Tokenomics",
  "On-chain": "On-chain",
  "Seguridad de red": "Network security",
  Mercado: "Market",
  "Oferta y demanda": "Supply and demand",
  "Curva y macro": "Curve and macro",
};

const FUNDAMENTALS_EN: Record<string, { label?: string; description: string; examples: string }> = {
  volume: { label: "Volume", description: "Amount traded. Shows whether there's real conviction behind a move.", examples: "High volume as price rises = strong confirmation. Low volume on a rally = weak signal. Compare with the average of previous days." },
  marketCap: { label: "Market cap", description: "Total value of the asset. Large companies have a high market cap.", examples: "Stocks with a high market cap are established companies. In crypto, a high market cap points to a mature project. Useful ratio for valuation." },
  revenue: { description: "Revenue of the company or protocol.", examples: "Revenue growing every quarter = healthy company. In crypto, revenue comes from fees. Compare growth with competitors." },
  trailingPe: { description: "Price divided by earnings. Tells you how much you pay for each dollar of profit.", examples: "Low P/E = cheap stock. High P/E = expensive stock or strong belief in the future. Compare with companies in the same sector." },
  forwardPe: { description: "Price divided by expected earnings. Reflects future expectations.", examples: "Forward P/E below trailing P/E = expected improvement. If both are high, the stock is expensive. Watch out when it drops sharply." },
  pegRatio: { description: "P/E adjusted for growth. Helps value companies with their growth in mind.", examples: "PEG < 1 = cheap considering growth. PEG between 1 and 2 = fair. Use it for growing tech companies." },
  priceToBook: { description: "Price over book value. Useful for asset-heavy companies.", examples: "P/B < 1.5 = cheap stock. A high P/B is normal for asset-light companies. Banks tend to have lower P/B." },
  priceToSales: { description: "Price over sales. Useful when there are no profits yet.", examples: "P/S < 2 = cheap company. P/S > 10 = high valuation. Ideal for growing companies without profits yet." },
  enterpriseToEbitda: { description: "Enterprise value over earnings before interest, taxes, depreciation and amortization.", examples: "EV/EBITDA < 8 = cheap company. > 15 = expensive. Good for comparing companies with different debt structures." },
  profitMargins: { label: "Net margin", description: "Bottom-line profit over revenue. Measures overall efficiency.", examples: "High net margin = efficient company. Rising margin = better operations. Compare with competitors in the same sector." },
  operatingMargins: { label: "Operating margin", description: "Operating profit over revenue, before interest and taxes.", examples: "Stable operating margin = predictable business. Rising margin = better operating efficiency. Ideally > 15%." },
  returnOnEquity: { description: "Return on shareholders' equity.", examples: "High ROE means capital is used well. ROE > 15% + growth = strong company. Watch out if it drops a lot." },
  returnOnAssets: { description: "Return on all of the company's assets.", examples: "ROA > 10% = efficient with its assets. For banks, ROA > 1% is good. Combine with ROE." },
  debtToEquity: { description: "How much debt a company has versus its own capital.", examples: "Low D/E = less debt risk. Very high D/E = financial warning sign. Sectors like utilities tolerate more debt." },
  currentRatio: { description: "Ability to pay short-term obligations.", examples: "Ratio > 1.5 = healthy. Ratio < 1 = trouble paying debts. Retail needs more liquidity than tech." },
  quickRatio: { description: "Liquidity without counting inventory.", examples: "Quick ratio > 1 = immediate liquidity. A low quick ratio is normal in retail because of inventory. Tech should be > 1." },
  dividendYield: { description: "Dividend return relative to the price.", examples: "Yield > 3% = good for income. Very high yield (> 6%): check that it's sustainable. REITs have high yields." },
  freeCashFlow: { description: "Cash generated after investments. Measures real cash generation.", examples: "Positive and growing FCF = healthy company. Persistently negative FCF = warning sign. Work out the FCF yield." },
  fdv: { description: "Valuation if every token were in circulation.", examples: "FDV close to market cap = almost every token is circulating. High FDV on new tokens = future inflation." },
  circulatingSupply: { description: "Tokens available in circulation.", examples: "High circulating supply + similar FDV = transparent. Locked team tokens = future scarcity." },
  totalSupply: { description: "All tokens issued so far.", examples: "Total supply growing fast = high inflation. Compare with circulating supply to gauge scarcity." },
  maxSupply: { description: "The maximum number of tokens that will ever exist.", examples: "Capped max supply = future scarcity. Bitcoin's 21M is the classic example. No cap requires trust." },
  inflationRate: { description: "Rate at which new tokens are issued.", examples: "Low inflation (< 5%) = sustainable tokens. High inflation = selling pressure. Ethereum reduced issuance with proof of stake." },
  activeAddresses: { description: "How many addresses use the network. Measures real adoption.", examples: "Addresses growing with price = accumulation. Falling = fewer users." },
  transactionVolume: { description: "Value of transactions on the network.", examples: "High volume + high fees = real activity. Bull markets bring rising volume." },
  transactionCount: { description: "Total number of transactions.", examples: "High transaction count = heavily used network. DeFi usually has many transactions." },
  feesGenerated: { description: "Fees generated by the network.", examples: "High fees = real demand. Users pay to use the network. Ethereum fees rise in bull markets." },
  tvl: { description: "Total value locked in DeFi protocols.", examples: "High TVL + few hacks = secure protocol. Rising TVL + falling token = opportunity." },
  hashRate: { description: "Mining power on proof-of-work networks.", examples: "High hash rate = security. Miners trust the network. Falling hash rate = warning sign." },
  stakingRatio: { description: "Share of tokens being staked.", examples: "High staking (> 50%) = security but less liquidity. Net yield = staking yield − inflation." },
  nakamotoCoefficient: { description: "How many actors would be needed to control the network.", examples: "High NC (> 5) = decentralized. Low NC (< 3) = highly centralized." },
  orderBookDepth: { description: "Liquidity available around the price.", examples: "Deep book = low slippage for large trades. Thin book = possible volatility." },
  developerActivity: { description: "Development activity on GitHub.", examples: "High development + cheap token = early project. Many commits = active maintenance." },
  userGrowth: { description: "Growth in the protocol's users.", examples: "Growth > 20% monthly = strong adoption. User retention matters." },
  priceToFeesRatio: { description: "Valuation relative to the fees generated.", examples: "Low ratio + rising fees = hidden value. Compare with traditional companies." },
  bitcoinDominance: { description: "Bitcoin's share of the crypto market.", examples: "Falling dominance = altseason (other coins lead the rally). High dominance = safe haven." },
  fearGreedIndex: { description: "Sentiment index for the crypto market.", examples: "Extreme fear (< 20) + low prices = buy zone. Extreme greed (> 80) = take profits." },
  inventoryLevels: { description: "Commodity stockpiles.", examples: "Low inventories + high demand = high prices. EIA reports are a common reference." },
  costOfProduction: { description: "Cost of producing one unit.", examples: "Price > production cost = positive margin. High-cost miners in a price slump = warning sign." },
  allInSustainingCost: { description: "All-in sustaining cost in mining.", examples: "Low AISC in gold = efficient mines. Compare AISC with price for timing." },
  reserveReplacementRatio: { description: "Ability to replace reserves.", examples: "Ratio > 100% = sustained reserves. Miners with a low ratio = depletion." },
  contangoBackwardation: { description: "Shape of the futures curve.", examples: "Backwardation = immediate scarcity (later futures cheaper). Contango = future abundance." },
  dollarIndexExposure: { description: "Relationship with the US dollar index.", examples: "Commodities fall when the dollar rises. Negative correlation is typical. Gold sometimes moves inversely." },
  inflationCorrelation: { description: "Relationship with inflation.", examples: "Commodities rise with inflation. A natural hedge against CPI. Correlation > 0.5 is good." },
  opecSpareCapacity: { description: "Spare production capacity of the OPEC cartel.", examples: "Low capacity = bullish for oil (scarcity). OPEC+ decisions move this number." },
  chineseDemandIndex: { description: "Estimated demand from China.", examples: "China buying lots of metals = support for higher prices. The manufacturing PMI is a useful gauge." },
  weatherIndex: { description: "Weather impact on agricultural commodities.", examples: "Drought for crops = high prices. Winter = more natural gas demand." },
};

export function localizeIndicator(def: IndicatorDefinition, locale: Locale) {
  if (locale === "es") return { ...def, categoryLabel: def.category as string };
  const en = INDICATORS_EN[def.id];
  return { ...def, ...(en ?? {}), categoryLabel: INDICATOR_CATEGORY_EN[def.category] ?? def.category };
}

export function localizeIndicatorCategory(category: string, locale: Locale) {
  return locale === "es" ? category : INDICATOR_CATEGORY_EN[category] ?? category;
}

export function localizeFundamental(def: FundamentalMetricDefinition, locale: Locale) {
  if (locale === "es") return { ...def, sectionLabel: def.section };
  const en = FUNDAMENTALS_EN[def.id];
  return { ...def, label: en?.label ?? def.label, description: en?.description ?? def.description, examples: en?.examples ?? def.examples, sectionLabel: SECTION_EN[def.section] ?? def.section };
}

export function localizeSection(section: string, locale: Locale) {
  return locale === "es" ? section : SECTION_EN[section] ?? section;
}
