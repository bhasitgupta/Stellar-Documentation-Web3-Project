// ═══════════════════════════════════════════════════════════════
// Transaction Tracking & History
// ═══════════════════════════════════════════════════════════════

import { TransactionStatus, type TransactionRecord } from "@/types";
import { STELLAR_CONFIG } from "./config";
import { getExplorerUrl } from "@/lib/utils";

/**
 * In-memory transaction store. In production, this could be
 * persisted to localStorage or a database.
 */
let transactionHistory: TransactionRecord[] = [];

/**
 * Add a new pending transaction to history.
 */
export function addPendingTransaction(
  hash: string,
  type: string,
  passportId?: number
): TransactionRecord {
  const record: TransactionRecord = {
    hash,
    status: TransactionStatus.Pending,
    timestamp: Math.floor(Date.now() / 1000),
    type,
    explorerUrl: getExplorerUrl(hash),
    passportId,
  };

  transactionHistory = [record, ...transactionHistory];
  return record;
}

/**
 * Update a transaction's status.
 */
export function updateTransactionStatus(
  hash: string,
  status: TransactionStatus,
  error?: string
): void {
  transactionHistory = transactionHistory.map((tx) =>
    tx.hash === hash ? { ...tx, status, error } : tx
  );
}

/**
 * Mark a transaction as confirmed.
 */
export function confirmTransaction(hash: string): void {
  updateTransactionStatus(hash, TransactionStatus.Confirmed);
}

/**
 * Mark a transaction as failed.
 */
export function failTransaction(hash: string, error: string): void {
  updateTransactionStatus(hash, TransactionStatus.Failed, error);
}

/**
 * Get all transaction history.
 */
export function getTransactionHistory(): TransactionRecord[] {
  return [...transactionHistory];
}

/**
 * Get recent transactions (last N).
 */
export function getRecentTransactions(count: number = 10): TransactionRecord[] {
  return transactionHistory.slice(0, count);
}

/**
 * Get transaction by hash.
 */
export function getTransaction(
  hash: string
): TransactionRecord | undefined {
  return transactionHistory.find((tx) => tx.hash === hash);
}

/**
 * Clear transaction history.
 */
export function clearTransactionHistory(): void {
  transactionHistory = [];
}

/**
 * Get the count of pending transactions.
 */
export function getPendingCount(): number {
  return transactionHistory.filter(
    (tx) => tx.status === TransactionStatus.Pending
  ).length;
}

/**
 * Load transaction history from localStorage (client-side persistence).
 */
export function loadTransactionHistory(): void {
  if (typeof window === "undefined") return;

  try {
    const stored = localStorage.getItem("atp_tx_history");
    if (stored) {
      transactionHistory = JSON.parse(stored);
    }
  } catch {
    console.error("Failed to load transaction history from localStorage");
  }
}

/**
 * Save transaction history to localStorage.
 */
export function saveTransactionHistory(): void {
  if (typeof window === "undefined") return;

  try {
    // Keep only the last 100 transactions
    const toSave = transactionHistory.slice(0, 100);
    localStorage.setItem("atp_tx_history", JSON.stringify(toSave));
  } catch {
    console.error("Failed to save transaction history to localStorage");
  }
}

/**
 * Generate a Stellar explorer URL for a transaction hash.
 */
export function getTxExplorerUrl(hash: string): string {
  return `${STELLAR_CONFIG.explorerUrl}/tx/${hash}`;
}

/**
 * Generate a Stellar explorer URL for an account.
 */
export function getAccountUrl(address: string): string {
  return `${STELLAR_CONFIG.explorerUrl}/account/${address}`;
}
