// ═══════════════════════════════════════════════════════════════
// useTransactions Hook — Transaction history management
// ═══════════════════════════════════════════════════════════════

"use client";

import { useEventStore } from "@/lib/stores/event-store";

export function useTransactions() {
  const { transactions, addTransaction, updateTransaction, clearTransactions } =
    useEventStore();

  // Zustand persist middleware handles localStorage automatically.
  // No manual load/save needed.

  return {
    transactions,
    addTransaction,
    updateTransaction,
    clearTransactions,
    pendingCount: transactions.filter((t) => t.status === "Pending").length,
  };
}

