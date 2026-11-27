// Copia del esquema del backend (portfolio-manager/src/main/resources/graphql/schema.graphqls)
// usada por el modo demo para ejecutar las queries del front en el navegador.
// Si el esquema del backend cambia, regenera este archivo.
export const backendSchemaSDL = /* GraphQL */ `
schema {
  query: Query
  mutation: Mutation
}

type Query {
  me: User
  portfolio(id: ID!): Portfolio
  portfolioByName(name: String!): Portfolio
  portfolioBySlug(slug: String!): Portfolio
  leaderboard: [Portfolio!]!
  portfolios(sort: String, limit: Int): [Portfolio!]!
  portfoliosByIds(ids: [ID!]!): [Portfolio!]!
  assetMovers(sort: String, limit: Int): AssetMovers
  assets: [Asset!]!
  assetsByCategory(category: String): [Asset!]!
  assetCategories: [String!]!
  searchSymbols(query: String!, limit: Int!): [Asset!]!
  myFeedbacks: [Feedback!]!
  adminUsers: [User!]!

  # NUEVOS - para frontend Explorer y charts
  asset(symbol: String!): Asset
  priceHistory(symbol: String!, range: String, days: Int): [PricePointUnion!]!
  ordersByPortfolio(portfolioId: ID!): [Order!]!
  # Internal query for order worker - returns all PENDING limit orders
    pendingLimitOrders: [Order]!
    # Internal query for order worker using API key
    internalPendingLimitOrders(apiKey: String!): [Order]!
    # Public shared portfolio
  sharedPortfolio(slug: String!): Portfolio
  transactions(startDate: String, endDate: String, page: Int, size: Int): TransactionPage!
}

type TransactionPage {
  content: [Transaction!]!
  totalElements: Int!
  totalPages: Int!
  number: Int!
}

type Feedback {
  id: ID!
  userId: ID!
  username: String!
  category: FeedbackCategory!
  message: String!
  createdAt: String!
  read: Boolean!
}

enum FeedbackCategory {
  QUEJA
  RECLAMO
  SUGERENCIA
  OTRO
}

type Asset {
  symbol: String!
  name: String
  category: String!
  description: String
  website: String
  logo: String
  sector: String
  industry: String
  marketCap: Float
  peRatio: Float
  dividendYield: Float
  beta: Float
  week52High: Float
  week52Low: Float
  price: Float
  change24h: Float
  changePercent24h: Float
  volume24h: Float
}

type Mutation {
  login(email: String!, password: String!): AuthResult
  updateProfile(username: String, email: String, language: String): User
  changePassword(currentPassword: String!, newPassword: String!): Boolean
  repairMyBalance: Boolean
  createPortfolio(name: String!, description: String, isPublic: Boolean): Portfolio
  buyAsset(portfolioId: ID!, symbol: String!, quantity: Float!, price: Float!): Portfolio
  sellAsset(portfolioId: ID!, symbol: String!, quantity: Float!, price: Float!): Portfolio
  assignCash(portfolioId: ID!, amount: Float!): Portfolio
  withdrawAssignedCash(portfolioId: ID!, amount: Float!): Portfolio
  buyAssetByUSD(portfolioId: ID!, symbol: String!, usdAmount: Float!, price: Float!): Portfolio
  sellAssetByUSD(portfolioId: ID!, symbol: String!, usdAmount: Float!, price: Float!): Portfolio
  deposit(amount: Float!): User
  withdraw(amount: Float!): User
  deletePortfolio(id: ID!): Boolean
  toggleVisibility(portfolioId: ID!, isPublic: Boolean!): Portfolio
  repairBalance: Boolean
  adminSetRole(userId: ID!, role: String!): User
  adminDeactivateUser(userId: ID!): Boolean
  dismissWelcome: User
  createLimitOrder(portfolioId: ID!, type: OrderType!, symbol: String!, targetPrice: Float!, quantity: Float, usdAmount: Float, expiresAt: String): Order
  cancelOrder(orderId: ID!): Order
  fillLimitOrder(orderId: ID!, fillPrice: Float!, userId: ID): Order
  expireLimitOrder(orderId: ID!, userId: ID): Order
}

type AuthResult {
  token: String!
  refreshToken: String!
  user: User!
}

type User {
  id: ID!
  username: String!
  email: String!
  cashBalance: Float!
  lockedBalance: Float!
  language: String!
  role: String!
  active: Boolean!
  createdAt: String
  showWelcome: Boolean!
}

type Portfolio {
  id: ID!
  name: String!
  description: String
  totalValue: Float!
  allocatedCash: Float!
  lockedCash: Float!
  totalAssigned: Float!
  totalWithdrawn: Float!
  positionsValue: Float!
  currency: String!
  isDefault: Boolean!
  performance: Float!
  isPublic: Boolean!
  shareSlug: String
  userId: ID!
  positions: [Position!]!
  transactions: [Transaction!]!
  ordersByPortfolio: [Order!]!
  createdAt: String!
}

type Transaction {
  id: ID!
  symbol: String!
  type: String!
  quantity: Float!
  price: Float!
  totalAmount: Float!
  timestamp: String!
  balanceTransaction: Float!
  totalValue: Float!
  portfolioName: String
}

enum OrderType {
  BUY_LIMIT
  SELL_LIMIT
}

type Order {
  id: ID!
  portfolioId: ID!
  portfolioName: String
  userId: ID!
  type: OrderType!
  symbol: String!
  targetPrice: Float!
  quantity: Float
  usdAmount: Float
  status: String!
  createdAt: String!
  expiresAt: String
  filledPrice: Float
  filledQuantity: Float
  filledAt: String
}

type Position {
  id: ID!
  symbol: String!
  quantity: Float!
  averagePurchasePrice: Float!
  currentPrice: Float
}

type AssetMover {
  symbol: String!
  name: String
  price: Float!
  changePercent: Float!
  changeValue: Float!
  volume: Float!
  changePercent24h: Float!
  change24h: Float! @deprecated(reason: "Use changePercent24h")
  volume24h: Float!
}

type AssetMovers {
  topGainers: [AssetMover!]!
  topLosers: [AssetMover!]!
  mostTraded: [AssetMover!]!
}

# Base interface - fields common to ALL asset types
interface PricePoint {
  timestamp: String!
  open: Float!
  high: Float!
  low: Float!
  close: Float!
  volume: Float!
  date: String
  marketCap: Float
}

# Stock-specific fields
type StockPricePoint implements PricePoint {
  timestamp: String!
  open: Float!
  high: Float!
  low: Float!
  close: Float!
  volume: Float!
  date: String
  marketCap: Float
  trailingPe: Float
  forwardPe: Float
  pegRatio: Float
  priceToBook: Float
  priceToSales: Float
  enterpriseToEbitda: Float
  profitMargins: Float
  operatingMargins: Float
  returnOnEquity: Float
  returnOnAssets: Float
  debtToEquity: Float
  currentRatio: Float
  quickRatio: Float
  dividendYield: Float
  freeCashFlow: Float
}

# Crypto-specific fields
type CryptoPricePoint implements PricePoint {
  timestamp: String!
  open: Float!
  high: Float!
  low: Float!
  close: Float!
  volume: Float!
  date: String
  marketCap: Float
  circulatingSupply: Float
  totalSupply: Float
  maxSupply: Float
  inflationRate: Float
  fdv: Float
  activeAddresses: Float
  transactionVolume: Float
  transactionCount: Float
  feesGenerated: Float
  tvl: Float
  hashRate: Float
  stakingRatio: Float
  nakamotoCoefficient: Float
  orderBookDepth: Float
  developerActivity: Float
  userGrowth: Float
  revenue: Float
  priceToFeesRatio: Float
  bitcoinDominance: Float
  fearGreedIndex: Float
}

# Commodity-specific fields
type CommodityPricePoint implements PricePoint {
  timestamp: String!
  open: Float!
  high: Float!
  low: Float!
  close: Float!
  volume: Float!
  date: String
  marketCap: Float
  inventoryLevels: Float
  costOfProduction: Float
  allInSustainingCost: Float
  reserveReplacementRatio: Float
  contangoBackwardation: Float
  dollarIndexExposure: Float
  inflationCorrelation: Float
  opecSpareCapacity: Float
  chineseDemandIndex: Float
  weatherIndex: Float
}

# Forex-specific fields (minimal - mostly just OHLCV)
type ForexPricePoint implements PricePoint {
  timestamp: String!
  open: Float!
  high: Float!
  low: Float!
  close: Float!
  volume: Float!
  date: String
  marketCap: Float
}

union PricePointUnion = StockPricePoint | CryptoPricePoint | CommodityPricePoint | ForexPricePoint`;

// Campos que el front usa pero que el esquema del backend todavía no declara.
export const mockSchemaExtensions = /* GraphQL */ `
  extend type Mutation {
    submitFeedback(category: FeedbackCategory!, message: String!): Feedback
  }
`;
