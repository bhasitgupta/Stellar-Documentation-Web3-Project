"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  connectFreighter,
  connectDemoWallet,
  getAccountBalances,
} from "@/lib/stellar/wallet";
import { useWalletStore } from "@/lib/stores/wallet-store";
import { toast } from "sonner";
import { Rocket, Zap, ExternalLink, Loader2, ShieldCheck } from "lucide-react";

interface WalletModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function WalletModal({ open, onOpenChange }: WalletModalProps) {
  const store = useWalletStore();
  const [loadingType, setLoadingType] = useState<string | null>(null);

  const handleConnectFreighter = async () => {
    setLoadingType("freighter");
    try {
      // Always call connectFreighter() which invokes requestAccess() popup!
      const address = await connectFreighter();
      store.setAddress(address);

      const balances = await getAccountBalances(address);
      store.setBalances(balances);

      toast.success("Freighter Connected!", {
        description: `Connected to ${address.slice(0, 6)}...${address.slice(-4)}`,
      });
      onOpenChange(false);
    } catch (err: any) {
      toast.error("Freighter Connection Error", {
        description:
          err?.message ||
          "Could not connect to Freighter extension. Please check extension status.",
      });
    } finally {
      setLoadingType(null);
    }
  };

  const handleConnectDemo = async () => {
    setLoadingType("demo");
    try {
      const address = await connectDemoWallet();
      store.setAddress(address);

      const balances = await getAccountBalances(address);
      store.setBalances(balances);

      toast.success("Testnet Wallet Connected!", {
        description: `Funded testnet account ${address.slice(0, 6)}...${address.slice(-4)} ready!`,
      });
      onOpenChange(false);
    } catch (err: any) {
      toast.error("Demo Wallet Error", {
        description: err?.message || "Failed to create testnet demo wallet.",
      });
    } finally {
      setLoadingType(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-card sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <ShieldCheck className="h-6 w-6 text-primary" />
            Connect Stellar Wallet
          </DialogTitle>
          <DialogDescription>
            Choose how you want to connect and sign transactions on Stellar Testnet.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          {/* Freighter Option */}
          <div className="relative group">
            <button
              onClick={handleConnectFreighter}
              disabled={!!loadingType}
              className="w-full text-left glass-hover p-4 rounded-xl border border-border flex items-center justify-between transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                  <Rocket className="h-5 w-5 text-purple-400" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">Freighter Wallet</span>
                    <Badge variant="purple" className="text-[10px]">
                      Extension
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Click to open Freighter extension popup window
                  </p>
                </div>
              </div>

              {loadingType === "freighter" ? (
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
              ) : null}
            </button>
          </div>

          {/* Instant 1-Click Testnet Demo Wallet */}
          <button
            onClick={handleConnectDemo}
            disabled={!!loadingType}
            className="w-full text-left glass-hover p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 flex items-center justify-between transition-all"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                <Zap className="h-5 w-5 text-emerald-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">Instant Testnet Wallet</span>
                  <Badge variant="success" className="text-[10px]">
                    1-Click Demo
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Auto-funded testnet account. Instant 1-click test!
                </p>
              </div>
            </div>

            {loadingType === "demo" ? (
              <Loader2 className="h-5 w-5 animate-spin text-emerald-400" />
            ) : null}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
