"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMutation, gql } from "@apollo/client";
import { Plus } from "lucide-react";
import { toast } from "sonner";

const CREATE_PORTFOLIO_MUTATION = gql`
  mutation CreatePortfolio($name: String!, $description: String, $isPublic: Boolean) {
    createPortfolio(name: $name, description: $description, isPublic: $isPublic) {
      id
      name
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

export function CreatePortfolioDialog() {
    const [open, setOpen] = useState(false);
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [isPublic, setIsPublic] = useState(false);

    const [createPortfolio, { loading }] = useMutation(CREATE_PORTFOLIO_MUTATION, {
        refetchQueries: [
          { query: ME_QUERY },
          { query: PORTFOLIOS_QUERY },
          { query: DASHBOARD_QUERY, variables: { sort: "volatile", limit: 8 } },
      // Queries activas de las pantallas (por nombre): así se refrescan aunque usen otros campos.
      "GetDashboardData", "GetPortfolioDetail", "GetPortfolios", "GetTransactions", "GetPendingLimitOrders",
        ],
        awaitRefetchQueries: true,
        onCompleted: () => {
            toast.success("¡Portafolio inicializado correctamente!");
            setOpen(false);
            setName("");
            setDescription("");
        },
        onError: (err) => toast.error(`Fallo en despliegue: ${err.message}`)
    });

    const handleCreate = async () => {
        const normalizedName = name.trim();
        if (!normalizedName) {
            toast.error("El nombre del portafolio es obligatorio.");
            return;
        }
        if (normalizedName.includes("/")) {
            toast.error("El nombre del portafolio no puede contener /.");
            return;
        }
        await createPortfolio({
            variables: { name: normalizedName, description, isPublic }
        });
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="bg-[var(--brand)] text-[var(--brand-ink)] hover:brightness-110 font-semibold gap-2 rounded-lg h-9">
                    <Plus className="h-4 w-4" /> Nuevo portafolio
                </Button>
            </DialogTrigger>
            <DialogContent className="glass border-none text-white sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="text-lg font-semibold tracking-tight">
                        Crear Portafolio
                    </DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <label className="text-xs uppercase tracking-[0.1em] text-slate-500 font-bold">Nombre del Portafolio</label>
                        <Input
                            placeholder="Ej: Crecimiento_Agresivo_H1"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="bg-black/40 border-white/10 text-white placeholder:text-slate-700 rounded-xl"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs uppercase tracking-[0.1em] text-slate-500 font-bold">Descripción (Opcional)</label>
                        <Input
                            placeholder="Detalles sobre la estrategia de inversión..."
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="bg-black/40 border-white/10 text-white placeholder:text-slate-700 rounded-xl"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            id="isPublic"
                            checked={isPublic}
                            onChange={(e) => setIsPublic(e.target.checked)}
                            className="h-4 w-4 rounded border-white/20 bg-black/40 text-emerald-300 focus:ring-emerald-300"
                        />
                        <label htmlFor="isPublic" className="text-sm text-slate-300 cursor-pointer">
                            Hacer portafolio público (visible en leaderboard)
                        </label>
                    </div>
                </div>
                <DialogFooter>
                    <Button
                        onClick={handleCreate}
                        disabled={loading}
                        className="w-full bg-[var(--brand)] text-[var(--brand-ink)] hover:brightness-110 font-semibold h-12 rounded-xl"
                    >
                        {loading ? "INICIALIZANDO..." : "DESPLEGAR ESTRATEGIA"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
