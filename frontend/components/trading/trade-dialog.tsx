"use client";

import { useMemo, useState } from "react";
import { gql, useMutation, useQuery } from "@apollo/client";
import { ShoppingCart, TrendingDown, Wallet } from "lucide-react";
import { toast } from "sonner";

import { SymbolAutocomplete } from "@/components/trading/symbol-autocomplete";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useT } from "@/lib/i18n/provider";
import { formatPrice, formatUSD } from "@/lib/format";

const BUY_ASSET_MUTATION = gql`
  mutation BuyAsset($portfolioId: ID!, $symbol: String!, $quantity: Float!, $price: Float!) {
    buyAsset(portfolioId: $portfolioId, symbol: $symbol, quantity: $quantity, price: $price) {
      id
    }
  }
`;

const SELL_ASSET_MUTATION = gql`
  mutation SellAsset($portfolioId: ID!, $symbol: String!, $quantity: Float!, $price: Float!) {
    sellAsset(portfolioId: $portfolioId, symbol: $symbol, quantity: $quantity, price: $price) {
      id
    }
  }
`;

const BUY_ASSET_BY_USD_MUTATION = gql`
  mutation BuyAssetByUSD($portfolioId: ID!, $symbol: String!, $usdAmount: Float!, $price: Float!) {
    buyAssetByUSD(portfolioId: $portfolioId, symbol: $symbol, usdAmount: $usdAmount, price: $price) {
      id
    }
  }
`;

const SELL_ASSET_BY_USD_MUTATION = gql`
  mutation SellAssetByUSD($portfolioId: ID!, $symbol: String!, $usdAmount: Float!, $price: Float!) {
    sellAssetByUSD(portfolioId: $portfolioId, symbol: $symbol, usdAmount: $usdAmount, price: $price) {
      id
    }
  }
`;

const CREATE_LIMIT_ORDER_MUTATION = gql`
  mutation CreateLimitOrder(
    $portfolioId: ID!
    $type: OrderType!
    $symbol: String!
    $targetPrice: Float!
    $quantity: Float
    $usdAmount: Float
    $expiresAt: String
  ) {
    createLimitOrder(
      portfolioId: $portfolioId
      type: $type
      symbol: $symbol
      targetPrice: $targetPrice
      quantity: $quantity
      usdAmount: $usdAmount
      expiresAt: $expiresAt
    ) {
      id
      status
    }
  }
`;

const STOCK_PRICE_QUERY = gql`
  query AssetPrice($symbol: String!) {
    asset(symbol: $symbol) {
      symbol
      price
    }
  }
`;

// Queries for cache invalidation after mutations
const ME_QUERY = gql`
  query GetMeForWelcome {
    me {
      id
      role
      showWelcome
      cashBalance
      lockedBalance
    }
  }
`;

const PORTFOLIOS_QUERY = gql`
  query GetPortfolios {
    portfolios {
      id
      name
      performance
      shareSlug
      allocatedCash
      positions {
        id
        symbol
        quantity
        averagePurchasePrice
        currentPrice
      }
    }
  }
`;

const DASHBOARD_QUERY = gql`
  query GetDashboardData($sort: String!, $limit: Int!) {
    me {
      id
      username
      cashBalance
      lockedBalance
    }
    portfolios {
      id
      name
      performance
      shareSlug
      allocatedCash
      positions {
        id
        symbol
        quantity
        averagePurchasePrice
        currentPrice
      }
    }
    assetMovers(sort: $sort, limit: $limit) {
      topGainers {
        symbol
        name
        price
        changePercent
        changeValue
        volume
      }
      topLosers {
        symbol
        name
        price
        changePercent
        changeValue
        volume
      }
      mostTraded {
        symbol
        name
        price
        changePercent
        changeValue
        volume
      }
    }
  }
`;

interface Position {
  symbol: string;
  quantity: number;
  averagePurchasePrice: number;
  currentPrice?: number;
}

interface Portfolio {
  id: string;
  name: string;
  allocatedCash?: number;
  lockedCash?: number;
  positions: Position[];
}

interface TradeVariables {
  portfolioId: string;
  symbol: string;
  price?: number;
  quantity?: number;
  usdAmount?: number;
  targetPrice?: number;
  type?: string;
  expiresAt?: string;
}

interface TradeDialogProps {
  portfolios: Portfolio[];
  defaultType?: "buy" | "sell";
  portfolioPositions?: Map<string, Position[]>;
  initialSymbol?: string;
  children?: React.ReactNode;
  open?: boolean;
  isOpen?: boolean;
  onClose?: () => void;
  onOpenChange?: (open: boolean) => void;
}

const formatQuantity = (value: number) => value.toFixed(8).replace(/\.?0+$/, "");

export function TradeDialog({
  portfolios,
  defaultType = "buy",
  portfolioPositions,
  initialSymbol = "",
  children,
  open,
  isOpen,
  onClose,
  onOpenChange,
}: TradeDialogProps) {
  const tt = useT();
  const TR = tt.trade;
  const [internalOpen, setInternalOpen] = useState(false);
  // Lazy initializers - avoid setState in effects
  const [type, setType] = useState<"buy" | "sell">(defaultType);
  const [orderType, setOrderType] = useState<"market" | "limit">("market");
  const [tradingMode, setTradingMode] = useState<"quantity" | "usd">("quantity");
  const [selectedPortfolioId, setPortfolioId] = useState(() => portfolios[0]?.id ?? "");
  // Si los portafolios llegan después de montar el diálogo, se usa el primero: es el que ya muestra el
  // selector. Antes quedaba vacío y comprar fallaba con "rellena todos los campos" y $0.00 disponibles.
  const portfolioId = portfolios.some((p) => p.id === selectedPortfolioId) ? selectedPortfolioId : (portfolios[0]?.id ?? "");
  const [symbol, setSymbol] = useState(() => initialSymbol.toUpperCase());
  const [quantity, setQuantity] = useState("");
  const [usdAmount, setUsdAmount] = useState("");
  const [price, setPrice] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [hasExpiration, setHasExpiration] = useState(false);

  const controlledOpen = isOpen ?? open;
  const dialogOpen = controlledOpen ?? internalOpen;

  const setDialogState = (nextOpen: boolean) => {
    if (controlledOpen === undefined) {
      setInternalOpen(nextOpen);
    }
    onOpenChange?.(nextOpen);
    if (!nextOpen) {
      onClose?.();
    }
  };

  const currentPortfolioPositions = useMemo(
    () => portfolioPositions?.get(portfolioId) ?? portfolios.find((portfolio) => portfolio.id === portfolioId)?.positions ?? [],
    [portfolioId, portfolioPositions, portfolios],
  );

  const { data: priceData, loading: priceLoading, refetch: refetchPrice } = useQuery(STOCK_PRICE_QUERY, {
    variables: { symbol },
    skip: !symbol || orderType !== "market",
    fetchPolicy: "network-only",
  });

  const currentMarketPrice = useMemo(() => priceData?.asset?.price ?? null, [priceData?.asset?.price]);

  // Cálculo barato: sin useMemo (el React Compiler no podía preservar la memoización manual).
  const marketPrice: number | undefined = priceData?.asset?.price;
  const effectivePrice = orderType === "market" && marketPrice ? String(marketPrice) : price;

  const calculatedQuantity = useMemo(() => {
    if (tradingMode === "usd" && effectivePrice && usdAmount) {
      return (parseFloat(usdAmount) / parseFloat(effectivePrice)).toFixed(8);
    }
    return quantity;
  }, [effectivePrice, quantity, tradingMode, usdAmount]);

  const calculatedUSD = useMemo(() => {
    if (tradingMode === "quantity" && effectivePrice && quantity) {
      return (parseFloat(quantity) * parseFloat(effectivePrice)).toFixed(2);
    }
    return usdAmount;
  }, [effectivePrice, quantity, tradingMode, usdAmount]);

  const resetForm = () => {
    setQuantity("");
    setUsdAmount("");
    setExpiresAt("");
    if (orderType === "limit") {
      setPrice("");
    }
  };

  const handleCompleted = (message: string) => {
    toast.success(message);
    setDialogState(false);
    resetForm();
  };

  const handleError = (message: string) => (err: Error) => {
    toast.error(`${message}: ${err.message}`);
  };

  const [buyAsset, { loading: buyLoading }] = useMutation(BUY_ASSET_MUTATION, {
    refetchQueries: [
      { query: ME_QUERY },
      { query: PORTFOLIOS_QUERY },
      { query: DASHBOARD_QUERY, variables: { sort: "volatile", limit: 8 } },
      // Queries activas de las pantallas (por nombre): así se refrescan aunque usen otros campos.
      "GetDashboardData", "GetPortfolioDetail", "GetPortfolios", "GetTransactions", "GetPendingLimitOrders",
    ],
    awaitRefetchQueries: true,
    onCompleted: () => handleCompleted(TR.buyDone),
    onError: handleError(TR.buyError),
  });

  const [sellAsset, { loading: sellLoading }] = useMutation(SELL_ASSET_MUTATION, {
    refetchQueries: [
      { query: ME_QUERY },
      { query: PORTFOLIOS_QUERY },
      { query: DASHBOARD_QUERY, variables: { sort: "volatile", limit: 8 } },
      // Queries activas de las pantallas (por nombre): así se refrescan aunque usen otros campos.
      "GetDashboardData", "GetPortfolioDetail", "GetPortfolios", "GetTransactions", "GetPendingLimitOrders",
    ],
    awaitRefetchQueries: true,
    onCompleted: () => handleCompleted(TR.sellDone),
    onError: handleError(TR.sellError),
  });

  const [buyAssetByUSD, { loading: buyUSDLoading }] = useMutation(BUY_ASSET_BY_USD_MUTATION, {
    refetchQueries: [
      { query: ME_QUERY },
      { query: PORTFOLIOS_QUERY },
      { query: DASHBOARD_QUERY, variables: { sort: "volatile", limit: 8 } },
      // Queries activas de las pantallas (por nombre): así se refrescan aunque usen otros campos.
      "GetDashboardData", "GetPortfolioDetail", "GetPortfolios", "GetTransactions", "GetPendingLimitOrders",
    ],
    awaitRefetchQueries: true,
    onCompleted: () => handleCompleted(TR.buyDone),
    onError: handleError(TR.buyError),
  });

  const [sellAssetByUSD, { loading: sellUSDLoading }] = useMutation(SELL_ASSET_BY_USD_MUTATION, {
    refetchQueries: [
      { query: ME_QUERY },
      { query: PORTFOLIOS_QUERY },
      { query: DASHBOARD_QUERY, variables: { sort: "volatile", limit: 8 } },
      // Queries activas de las pantallas (por nombre): así se refrescan aunque usen otros campos.
      "GetDashboardData", "GetPortfolioDetail", "GetPortfolios", "GetTransactions", "GetPendingLimitOrders",
    ],
    awaitRefetchQueries: true,
    onCompleted: () => handleCompleted(TR.sellDone),
    onError: handleError(TR.sellError),
  });

  const [createLimitOrder, { loading: limitOrderLoading }] = useMutation(CREATE_LIMIT_ORDER_MUTATION, {
    refetchQueries: [
      { query: ME_QUERY },
      { query: PORTFOLIOS_QUERY },
      { query: DASHBOARD_QUERY, variables: { sort: "volatile", limit: 8 } },
      // Queries activas de las pantallas (por nombre): así se refrescan aunque usen otros campos.
      "GetDashboardData", "GetPortfolioDetail", "GetPortfolios", "GetTransactions", "GetPendingLimitOrders",
    ],
    awaitRefetchQueries: true,
    onCompleted: () => handleCompleted(TR.limitDone),
    onError: handleError(TR.limitError),
  });

  const loading = buyLoading || sellLoading || buyUSDLoading || sellUSDLoading || limitOrderLoading;

  const handleSymbolChange = (value: string) => {
    const nextSymbol = value.toUpperCase();
    setSymbol(nextSymbol);
    if (orderType === "market" && nextSymbol) {
      refetchPrice({ symbol: nextSymbol });
    }
  };

  const handleTrade = async () => {
    if (!portfolioId || !symbol || !effectivePrice) {
      toast.error(TR.fillAll);
      return;
    }

    const parsedPrice = parseFloat(effectivePrice);
    if (Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      toast.error(TR.invalidPrice);
      return;
    }

    const variables: TradeVariables = {
      portfolioId,
      symbol,
      price: parsedPrice,
    };

    if (tradingMode === "quantity") {
      if (!quantity || parseFloat(quantity) <= 0) {
        toast.error(TR.invalidQty);
        return;
      }
      variables.quantity = parseFloat(quantity);
    } else {
      if (!usdAmount || parseFloat(usdAmount) <= 0) {
        toast.error(TR.invalidUsd);
        return;
      }
      variables.usdAmount = parseFloat(usdAmount);
    }

    if (orderType === "limit") {
      // Validate limit order price vs current market price
      if (currentMarketPrice) {
        if (type === "buy" && parsedPrice > currentMarketPrice) {
          toast.error(TR.buyLimitTooHigh(formatPrice(parsedPrice), formatPrice(currentMarketPrice)));
          return;
        }
        if (type === "sell" && parsedPrice < currentMarketPrice) {
          toast.error(TR.sellLimitTooLow(formatPrice(parsedPrice), formatPrice(currentMarketPrice)));
          return;
        }
      }
      variables.type = type === "buy" ? "BUY_LIMIT" : "SELL_LIMIT";
      variables.targetPrice = parsedPrice;
      variables.expiresAt = expiresAt || undefined;
      await createLimitOrder({ variables });
      return;
    }

    if (type === "buy") {
      if (tradingMode === "quantity") {
        await buyAsset({ variables: variables as Required<Pick<TradeVariables, "portfolioId" | "symbol" | "price" | "quantity">> });
      } else {
        await buyAssetByUSD({ variables: variables as Required<Pick<TradeVariables, "portfolioId" | "symbol" | "price" | "usdAmount">> });
      }
      return;
    }

    if (tradingMode === "quantity") {
      await sellAsset({ variables: variables as Required<Pick<TradeVariables, "portfolioId" | "symbol" | "price" | "quantity">> });
    } else {
      await sellAssetByUSD({ variables: variables as Required<Pick<TradeVariables, "portfolioId" | "symbol" | "price" | "usdAmount">> });
    }
  };

  const actionLabel =
    orderType === "limit"
      ? type === "buy"
        ? TR.createLimitBuy
        : TR.createLimitSell
      : type === "buy"
        ? TR.buyNow
        : TR.sellNow;

  return (
    <Dialog open={dialogOpen} onOpenChange={setDialogState}>
      <DialogTrigger asChild>
        {children ?? (
          <Button
            className={
              defaultType === "buy"
                ? "h-16 rounded-xl gap-2 bg-[var(--brand)] font-semibold text-[var(--brand-ink)] hover:brightness-110"
                : "h-16 rounded-xl gap-2 border border-white/10 bg-transparent font-bold text-white hover:bg-white/5"
            }
          >
            {defaultType === "buy" ? <ShoppingCart className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
            {defaultType === "buy" ? TR.triggerBuy : TR.triggerSell}
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="glass border-none text-white sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold tracking-tight">{TR.title}</DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setType("buy")}
              className={
                type === "buy"
                  ? "rounded-xl bg-white px-4 py-2 text-sm font-semibold text-black"
                  : "rounded-xl bg-white/5 px-4 py-2 text-sm font-semibold text-slate-400 hover:text-white"
              }
            >
              {TR.buy}
            </button>
            <button
              type="button"
              onClick={() => setType("sell")}
              className={
                type === "sell"
                  ? "rounded-xl bg-white px-4 py-2 text-sm font-semibold text-black"
                  : "rounded-xl bg-white/5 px-4 py-2 text-sm font-semibold text-slate-400 hover:text-white"
              }
            >
              {TR.sell}
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-[0.1em] text-slate-500">{TR.portfolio}</label>
              <select
                value={portfolioId}
                onChange={(event) => setPortfolioId(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none"
              >
                {portfolios.map((portfolio) => (
                  <option key={portfolio.id} value={portfolio.id}>
                    {portfolio.name}
                  </option>
                ))}
              </select>
              {/* Show available cash for selected portfolio */}
              <p className="text-[11px] text-slate-500 flex items-center gap-1">
                <Wallet className="h-3 w-3" />
                {TR.cashInPortfolio(formatUSD(portfolios.find(p => p.id === portfolioId)?.allocatedCash ?? 0))}
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-xs uppercase tracking-[0.1em] text-slate-500">{TR.orderType}</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setOrderType("market")}
                  className={
                    orderType === "market"
                      ? "rounded-xl bg-emerald-300/15 px-3 py-2 text-sm font-medium text-emerald-200"
                      : "rounded-xl bg-white/5 px-3 py-2 text-sm font-medium text-slate-400"
                  }
                >
                  {TR.market}
                </button>
                <button
                  type="button"
                  onClick={() => setOrderType("limit")}
                  className={
                    orderType === "limit"
                      ? "rounded-xl bg-sky-300/15 px-3 py-2 text-sm font-medium text-sky-200"
                      : "rounded-xl bg-white/5 px-3 py-2 text-sm font-medium text-slate-400"
                  }
                >
                  {TR.limit}
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs uppercase tracking-[0.1em] text-slate-500">{TR.symbol}</label>
            {type === "sell" && currentPortfolioPositions.length > 0 ? (
              <select
                value={symbol}
                onChange={(event) => handleSymbolChange(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none"
              >
                <option value="">{TR.selectAsset}</option>
                {currentPortfolioPositions.map((position) => (
                  <option key={position.symbol} value={position.symbol}>
                    {position.symbol} ({formatQuantity(position.quantity)} disponibles)
                  </option>
                ))}
              </select>
            ) : (
              <SymbolAutocomplete
                value={symbol}
                onChange={handleSymbolChange}
                placeholder="AAPL, BTC, ETH..."
                inputClassName="rounded-xl"
              />
            )}
            {type === "sell" && currentPortfolioPositions.length === 0 && (
              <p className="text-[11px] text-orange-300">{TR.noAssetsToSell}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-[0.1em] text-slate-500">{TR.mode}</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTradingMode("quantity")}
                  className={
                    tradingMode === "quantity"
                      ? "rounded-xl bg-white px-3 py-2 text-sm font-medium text-black"
                      : "rounded-xl bg-white/5 px-3 py-2 text-sm font-medium text-slate-400"
                  }
                >
                  {TR.quantity}
                </button>
                <button
                  type="button"
                  onClick={() => setTradingMode("usd")}
                  className={
                    tradingMode === "usd"
                      ? "rounded-xl bg-white px-3 py-2 text-sm font-medium text-black"
                      : "rounded-xl bg-white/5 px-3 py-2 text-sm font-medium text-slate-400"
                  }
                >
                  USD
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs uppercase tracking-[0.1em] text-slate-500">
                {tradingMode === "quantity" ? TR.quantity : TR.usdAmount}
              </label>
              <Input
                type="number"
                value={tradingMode === "quantity" ? quantity : usdAmount}
                onChange={(event) =>
                  tradingMode === "quantity" ? setQuantity(event.target.value) : setUsdAmount(event.target.value)
                }
                placeholder="0.00"
                className="border-white/10 bg-black/40 text-white"
              />
              {effectivePrice && (quantity || usdAmount) && (
                <p className="text-[11px] text-slate-500">
                  {tradingMode === "quantity"
                    ? TR.estValue(formatUSD(Number(calculatedUSD) || 0))
                    : TR.estQty(calculatedQuantity)}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs uppercase tracking-[0.1em] text-slate-500">
              {orderType === "market" ? TR.marketPrice : TR.targetPrice}
            </label>
            <Input
              type="number"
              value={effectivePrice}
              onChange={(event) => setPrice(event.target.value)}
              disabled={orderType === "market"}
              placeholder={orderType === "market" ? TR.loadingPrice : "0.00"}
              className="border-white/10 bg-black/40 text-white disabled:opacity-70"
            />
            {orderType === "limit" && (
              <div className="space-y-2">
                <label className="text-xs uppercase tracking-[0.1em] text-slate-500">
                  {TR.expiration}
                </label>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasExpiration}
                      onChange={(e) => {
                        setHasExpiration(e.target.checked);
                        if (!e.target.checked) setExpiresAt("");
                      }}
                      className="rounded border-white/20 bg-black/40 text-emerald-400 focus:ring-emerald-400"
                    />
                    <span className="text-sm text-slate-300">{TR.setExpiration}</span>
                  </label>
                </div>
                {hasExpiration && (
                  <Input
                    type="datetime-local"
                    value={expiresAt}
                    onChange={(event) => setExpiresAt(event.target.value)}
                    className="border-white/10 bg-black/40 text-white"
                  />
                )}
                <p className="text-[11px] text-slate-500">
                  {hasExpiration ? TR.expiresOn : TR.neverExpires}
                </p>
              </div>
            )}
            {orderType === "market" && (
              <p className="text-[11px] text-slate-500">
                {priceLoading && symbol ? TR.fetchingPrice : priceData?.asset?.price ? TR.lastPrice(formatPrice(priceData.asset.price)) : TR.selectSymbol}
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button
            onClick={handleTrade}
            disabled={loading || !portfolios.length}
            className={
              type === "buy"
                ? "w-full bg-green-500 font-semibold text-white hover:bg-green-600"
                : "w-full bg-rose-500 font-semibold text-white hover:bg-rose-600"
            }
          >
            {loading ? "Procesando..." : actionLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
