// ═══════════════════════════════════════════════════════════════
// Event Store — Zustand with localStorage persistence
// ═══════════════════════════════════════════════════════════════

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ActivityEvent, TransactionRecord } from "@/types";

interface EventState {
  // Events
  events: ActivityEvent[];
  isPolling: boolean;
  lastLedger: number;

  // Transactions
  transactions: TransactionRecord[];

  // Actions
  addEvents: (newEvents: ActivityEvent[]) => void;
  setPolling: (isPolling: boolean) => void;
  setLastLedger: (ledger: number) => void;
  clearEvents: () => void;

  // Transaction actions
  addTransaction: (tx: TransactionRecord) => void;
  updateTransaction: (hash: string, updates: Partial<TransactionRecord>) => void;
  clearTransactions: () => void;
}

export const useEventStore = create<EventState>()(
  persist(
    (set) => ({
      events: [],
      isPolling: false,
      lastLedger: 0,
      transactions: [],

      addEvents: (newEvents) =>
        set((state) => {
          // Deduplicate by event id
          const existingIds = new Set(state.events.map((e) => e.id));
          const uniqueNew = newEvents.filter((e) => !existingIds.has(e.id));
          // Keep only last 200 events
          const combined = [...uniqueNew, ...state.events].slice(0, 200);
          return { events: combined };
        }),

      setPolling: (isPolling) => set({ isPolling }),

      setLastLedger: (lastLedger) => set({ lastLedger }),

      clearEvents: () => set({ events: [] }),

      addTransaction: (tx) =>
        set((state) => ({
          transactions: [tx, ...state.transactions].slice(0, 100),
        })),

      updateTransaction: (hash, updates) =>
        set((state) => ({
          transactions: state.transactions.map((tx) =>
            tx.hash === hash ? { ...tx, ...updates } : tx
          ),
        })),

      clearTransactions: () => set({ transactions: [] }),
    }),
    {
      name: "atp_events",
      partialize: (state) => ({
        transactions: state.transactions,
      }),
    }
  )
);
