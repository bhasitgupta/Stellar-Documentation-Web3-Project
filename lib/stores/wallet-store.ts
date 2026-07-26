// ═══════════════════════════════════════════════════════════════
// Wallet Store — Zustand with localStorage persistence
// ═══════════════════════════════════════════════════════════════

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { WalletBalance } from "@/types";

interface WalletState {
  // State
  address: string | null;
  isConnected: boolean;
  isConnecting: boolean;
  network: string;
  balances: WalletBalance[];
  error: string | null;

  // Actions
  setAddress: (address: string | null) => void;
  setConnected: (connected: boolean) => void;
  setConnecting: (connecting: boolean) => void;
  setNetwork: (network: string) => void;
  setBalances: (balances: WalletBalance[]) => void;
  setError: (error: string | null) => void;
  disconnect: () => void;
  reset: () => void;
}

const initialState = {
  address: null,
  isConnected: false,
  isConnecting: false,
  network: "testnet",
  balances: [],
  error: null,
};

export const useWalletStore = create<WalletState>()(
  persist(
    (set) => ({
      ...initialState,

      setAddress: (address) =>
        set({ address, isConnected: !!address, error: null }),

      setConnected: (isConnected) => set({ isConnected }),

      setConnecting: (isConnecting) => set({ isConnecting }),

      setNetwork: (network) => set({ network }),

      setBalances: (balances) => set({ balances }),

      setError: (error) => set({ error, isConnecting: false }),

      disconnect: () =>
        set({
          address: null,
          isConnected: false,
          isConnecting: false,
          balances: [],
          error: null,
        }),

      reset: () => set(initialState),
    }),
    {
      name: "atp_wallet",
      partialize: (state) => ({
        address: state.address,
        isConnected: state.isConnected,
        network: state.network,
      }),
    }
  )
);
