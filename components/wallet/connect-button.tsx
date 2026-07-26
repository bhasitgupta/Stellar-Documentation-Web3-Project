"use client";

import { useState } from "react";
import { useWallet } from "@/hooks/use-wallet";
import { Button } from "@/components/ui/button";
import { WalletModal } from "./wallet-modal";
import { truncateAddress } from "@/lib/utils";
import { Wallet, LogOut, Loader2 } from "lucide-react";

export function ConnectButton() {
  const { address, isConnected, isConnecting, disconnect } = useWallet();
  const [modalOpen, setModalOpen] = useState(false);

  if (isConnecting) {
    return (
      <Button variant="outline" disabled className="min-w-[160px]">
        <Loader2 className="h-4 w-4 animate-spin" />
        Connecting...
      </Button>
    );
  }

  if (isConnected && address) {
    return (
      <div className="flex items-center gap-2">
        <div className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-lg bg-secondary/50 border border-border text-sm">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-mono text-xs">{truncateAddress(address, 6)}</span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={disconnect}
          className="text-muted-foreground hover:text-destructive"
          title="Disconnect Wallet"
        >
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <>
      <Button
        onClick={() => setModalOpen(true)}
        variant="glow"
        className="min-w-[160px]"
      >
        <Wallet className="h-4 w-4" />
        Connect Wallet
      </Button>

      <WalletModal open={modalOpen} onOpenChange={setModalOpen} />
    </>
  );
}
