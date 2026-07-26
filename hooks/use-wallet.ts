// ═══════════════════════════════════════════════════════════════
// useWallet Hook — Wallet connection management
// ═══════════════════════════════════════════════════════════════

"use client";

import { useCallback, useEffect } from "react";
import { useWalletStore } from "@/lib/stores/wallet-store";
import {
  connectFreighter,
  getFreighterAddress,
  getAccountBalances,
  checkNetworkMismatch,
  getWalletErrorMessage,
  isFreighterInstalled,
} from "@/lib/stellar/wallet";
import { toast } from "sonner";

export function useWallet() {
  const store = useWalletStore();

  // Auto-reconnect on mount
  useEffect(() => {
    const autoConnect = async () => {
      if (!isFreighterInstalled()) return;

      try {
        const address = await getFreighterAddress();
        if (address) {
          store.setAddress(address);
          const balances = await getAccountBalances(address);
          store.setBalances(balances);
        }
      } catch {
        // Silent fail on auto-connect
      }
    };

    autoConnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const connect = useCallback(async () => {
    store.setConnecting(true);
    store.setError(null);

    try {
      // Check wallet installation
      if (!isFreighterInstalled()) {
        toast.error("Freighter wallet not found", {
          description: "Please install Freighter from freighter.app",
        });
        store.setError("Freighter wallet is not installed");
        return;
      }

      // Connect
      const address = await connectFreighter();
      store.setAddress(address);

      // Check network mismatch
      const mismatch = await checkNetworkMismatch();
      if (mismatch) {
        toast.warning("Network mismatch", {
          description:
            "Please switch to Testnet in your Freighter settings.",
        });
      }

      // Fetch balances
      const balances = await getAccountBalances(address);
      store.setBalances(balances);

      toast.success("Wallet connected", {
        description: `Connected to ${address.slice(0, 8)}...${address.slice(-4)}`,
      });
    } catch (error) {
      const message = getWalletErrorMessage(error);
      store.setError(message);
      toast.error("Connection failed", { description: message });
    } finally {
      store.setConnecting(false);
    }
  }, [store]);

  const disconnect = useCallback(() => {
    store.disconnect();
    toast.info("Wallet disconnected");
  }, [store]);

  const refreshBalances = useCallback(async () => {
    if (!store.address) return;
    try {
      const balances = await getAccountBalances(store.address);
      store.setBalances(balances);
    } catch {
      console.error("Failed to refresh balances");
    }
  }, [store]);

  return {
    address: store.address,
    isConnected: store.isConnected,
    isConnecting: store.isConnecting,
    network: store.network,
    balances: store.balances,
    error: store.error,
    connect,
    disconnect,
    refreshBalances,
  };
}
