"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMutation, gql } from "@apollo/client";
import { Banknote, Wallet } from "lucide-react";
import { toast } from "sonner";
import { useT } from "@/lib/i18n/provider";

const DEPOSIT_MUTATION = gql`
  mutation Deposit($amount: Float!) {
    deposit(amount: $amount) {
      id
      cashBalance
    }
  }
`;

const WITHDRAW_MUTATION = gql`
  mutation Withdraw($amount: Float!) {
    withdraw(amount: $amount) {
      id
      cashBalance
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
      allocatedCash
      totalAssigned
      totalWithdrawn
      totalValue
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
      totalAssigned
      totalWithdrawn
      totalValue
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

export function GlobalCashActionDialog({
    initialType = "deposit",
    children,
}: {
    initialType?: "deposit" | "withdraw";
    children?: React.ReactNode;
}) {
    const [open, setOpen] = useState(false);
    const t = useT();
    const C = t.cash;
    const [type, setType] = useState<"deposit" | "withdraw">(initialType);
    const [amount, setAmount] = useState("");

    const [deposit, { loading: depositLoading }] = useMutation(DEPOSIT_MUTATION, {
        refetchQueries: [
          { query: ME_QUERY },
          { query: PORTFOLIOS_QUERY },
          { query: DASHBOARD_QUERY, variables: { sort: "volatile", limit: 8 } },
      // Queries activas de las pantallas (por nombre): así se refrescan aunque usen otros campos.
      "GetDashboardData", "GetPortfolioDetail", "GetPortfolios", "GetTransactions", "GetPendingLimitOrders",
        ],
        awaitRefetchQueries: true,
        onCompleted: () => {
            toast.success(C.toppedUp);
            setOpen(false);
            setAmount("");
        },
        onError: (err) => toast.error(C.topupError(err.message))
    });

    const [withdraw, { loading: withdrawLoading }] = useMutation(WITHDRAW_MUTATION, {
        refetchQueries: [
          { query: ME_QUERY },
          { query: PORTFOLIOS_QUERY },
          { query: DASHBOARD_QUERY, variables: { sort: "volatile", limit: 8 } },
      // Queries activas de las pantallas (por nombre): así se refrescan aunque usen otros campos.
      "GetDashboardData", "GetPortfolioDetail", "GetPortfolios", "GetTransactions", "GetPendingLimitOrders",
        ],
        awaitRefetchQueries: true,
        onCompleted: () => {
            toast.success(C.walletWithdrawn);
            setOpen(false);
            setAmount("");
        },
        onError: (err) => toast.error(C.walletWithdrawError(err.message))
    });

    const loading = depositLoading || withdrawLoading;

    const handleAction = async () => {
        if (!amount || Number(amount) <= 0) {
            toast.error(C.invalidAmount);
            return;
        }

        const variables = {
            amount: parseFloat(amount)
        };

        if (type === "deposit") {
            await deposit({ variables });
        } else {
            await withdraw({ variables });
        }
    };

    return (
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                {children ? (
                    children
                ) : (
                    <Button variant="outline" className="h-16 rounded-xl border-white/10 text-white hover:bg-white/5 gap-2 uppercase font-bold">
                        <Banknote className="w-4 h-4" /> {initialType === "deposit" ? C.topup : C.withdraw}
                    </Button>
                )}
                </DialogTrigger>
            <DialogContent className="glass border-none text-white sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="text-lg font-semibold tracking-tight">
                        {C.walletTitle}
                    </DialogTitle>
                </DialogHeader>

                <div className="flex gap-2 p-1 bg-white/5 rounded-lg mb-4">
                    <button
                        onClick={() => setType("deposit")}
                        className={`flex-1 py-2 rounded-md transition-all text-sm font-bold ${type === "deposit" ? "bg-[var(--brand)] text-[var(--brand-ink)]" : "text-slate-400 hover:text-white"}`}
                    >
                        {C.topup}
                    </button>
                    <button
                        onClick={() => setType("withdraw")}
                        className={`flex-1 py-1 rounded-md transition-all text-sm font-bold ${type === "withdraw" ? "bg-[var(--brand)] text-[var(--brand-ink)]" : "text-slate-400 hover:text-white"}`}
                    >
                        {C.withdraw}
                    </button>
                </div>

                <div className="space-y-4 py-4">
                    <p className="text-[10px] text-slate-500 uppercase tracking-widest text-center mb-2">
                        {C.walletSubtitle}
                    </p>
                    <div className="space-y-2">
                        <label className="text-xs uppercase tracking-[0.1em] text-slate-500">{C.amount}</label>
                        <Input
                            type="number"
                            placeholder="0.00"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            className="bg-black/40 border-white/10 text-white placeholder:text-slate-700"
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button
                        onClick={handleAction}
                        disabled={loading}
                        className="w-full bg-[var(--brand)] text-[var(--brand-ink)] hover:brightness-110 font-semibold"
                    >
                        {loading ? C.processing : type === "deposit" ? C.confirmTopup : C.confirmWithdraw}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}