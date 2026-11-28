"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQuery, useMutation, gql } from "@apollo/client";
import { toast } from "sonner";
import { useT } from "@/lib/i18n/provider";
import { formatDate } from "@/lib/format";

const GET_ORDERS_QUERY = gql`
    query GetOrders($portfolioId: ID!) {
        ordersByPortfolio(portfolioId: $portfolioId) {
            id
            type
            symbol
            targetPrice
            quantity
            usdAmount
            status
            createdAt
            expiresAt
            filledPrice
            filledQuantity
        }
    }
`;

const CANCEL_ORDER_MUTATION = gql`
    mutation CancelOrder($orderId: ID!) {
        cancelOrder(orderId: $orderId) {
            id
            status
        }
    }
`;

const ME_QUERY = gql`
  query GetMe {
    me {
      id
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

interface Order {
    id: string;
    type: string;
    symbol: string;
    targetPrice: number;
    quantity?: number;
    usdAmount?: number;
    status: string;
    createdAt: string;
    expiresAt?: string;
    filledPrice?: number;
    filledQuantity?: number;
    filledAt?: string;
}

interface OrdersDialogProps {
    portfolioId: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function OrdersDialog({ portfolioId, open, onOpenChange }: OrdersDialogProps) {
    const O = useT().orders;
    const { data, refetch } = useQuery(GET_ORDERS_QUERY, {
        variables: { portfolioId },
        skip: !open
    });

    const [cancelOrder] = useMutation(CANCEL_ORDER_MUTATION, {
        refetchQueries: [
          { query: ME_QUERY },
          { query: PORTFOLIOS_QUERY },
          { query: DASHBOARD_QUERY, variables: { sort: "volatile", limit: 8 } },
      // Queries activas de las pantallas (por nombre): así se refrescan aunque usen otros campos.
      "GetDashboardData", "GetPortfolioDetail", "GetPortfolios", "GetTransactions", "GetPendingLimitOrders",
        ],
        awaitRefetchQueries: true,
        onCompleted: () => {
            toast.success(O.cancelled);
            refetch();
        },
        onError: (err) => toast.error(O.error(err.message))
    });

    const handleCancel = (orderId: string) => {
        cancelOrder({ variables: { orderId } });
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case "PENDING": return "bg-yellow-500";
            case "FILLED": return "bg-green-500";
            case "CANCELLED": return "bg-red-500";
            case "EXPIRED": return "bg-gray-500";
            default: return "bg-gray-500";
        }
    };

    const pendingOrders = data?.ordersByPortfolio?.filter((o: Order) => o.status === "PENDING") || [];
    // Only show pending orders in "Ver órdenes" dialog - others go to transaction history
    const hasPendingOrders = pendingOrders.length > 0;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="glass border-none text-white sm:max-w-2xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="text-lg font-semibold tracking-tight">
                        {O.title}
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                    {!hasPendingOrders ? (
                        <p className="text-center text-slate-400 py-8">
                            {O.empty}
                        </p>
                    ) : (
                        <div>
                            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">{O.pending}</h3>
                            {pendingOrders.map((order: Order) => (
                                <div key={order.id} className="bg-black/40 border border-white/10 rounded-lg p-4 mb-3">
                                    <div className="flex justify-between items-start mb-2">
                                        <div>
                                            <span className={`text-xs font-bold px-2 py-1 rounded ${order.type === "BUY_LIMIT" ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"
                                                }`}>
                                                {order.type === "BUY_LIMIT" ? O.buy : O.sell}
                                            </span>
                                            <span className="ml-2 font-bold">{order.symbol}</span>
                                        </div>
                                        <Badge className={getStatusColor(order.status)}>
                                            {O.status[order.status] ?? order.status}
                                        </Badge>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2 text-sm">
                                        <div>
                                            <span className="text-slate-500">{O.target}</span>
                                            <span className="ml-2">${order.targetPrice?.toLocaleString()}</span>
                                        </div>
                                        <div>
                                            <span className="text-slate-500">{O.quantity}</span>
                                            <span className="ml-2">{order.quantity || order.usdAmount}</span>
                                        </div>
                                        <div>
                                            <span className="text-slate-500">{O.created}</span>
                                            <span className="ml-2">{formatDate(order.createdAt, { day: "2-digit", month: "short", year: "numeric" })}</span>
                                        </div>
                                        <div>
                                            <span className="text-slate-500">{O.expires}</span>
                                            <span className="ml-2">{order.expiresAt ? formatDate(order.expiresAt, { day: "2-digit", month: "short", year: "numeric" }) : O.never}</span>
                                        </div>
                                    </div>

                                    {order.status === "PENDING" && (
                                        <Button
                                            onClick={() => handleCancel(order.id)}
                                            variant="outline"
                                            className="mt-3 w-full border-red-500/50 text-red-400 hover:bg-red-500/10"
                                        >
                                            {O.cancel}
                                        </Button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}