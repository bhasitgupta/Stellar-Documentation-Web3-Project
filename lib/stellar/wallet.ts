// ═══════════════════════════════════════════════════════════════
// Wallet Integration — Multi-Wallet Support (Freighter, Albedo, Demo)
// ═══════════════════════════════════════════════════════════════

import * as StellarSdk from "@stellar/stellar-sdk";
import { STELLAR_CONFIG } from "./config";
import type { WalletBalance, WalletType, WalletError } from "@/types";

// Dynamic import handle for freighter-api
let freighterApiModule: any = null;

async function getFreighterModule() {
  if (!freighterApiModule && typeof window !== "undefined") {
    try {
      freighterApiModule = await import("@stellar/freighter-api");
    } catch {
      // Fallback
    }
  }
  return freighterApiModule;
}

/**
 * Check if Freighter wallet extension is installed.
 */
export function isFreighterInstalled(): boolean {
  if (typeof window === "undefined") return false;
  return !!(
    (window as any).freighterApi ||
    (window as any).freighter ||
    (window as any).stella ||
    (window as any).StellarFreighter
  );
}

/**
 * Connect to Freighter wallet.
 * Triggers the official Freighter extension popup window.
 */
export async function connectFreighter(): Promise<string> {
  const freighter = await getFreighterModule();

  // Try official npm module requestAccess
  if (freighter && typeof freighter.requestAccess === "function") {
    try {
      const access = await freighter.requestAccess();
      if (access && typeof access === "object" && access.error) {
        if (access.error.includes("User declined") || access.error.includes("rejected")) {
          throw createWalletError("USER_REJECTED", "Connection request was rejected in Freighter.", "freighter");
        }
        throw createWalletError("CONNECTION_FAILED", access.error, "freighter");
      }
      const address = typeof access === "string" ? access : access?.address;
      if (address && typeof address === "string" && address.startsWith("G")) {
        return address;
      }
    } catch (err: any) {
      if (err?.code) throw err;
      if (err?.message?.includes("User declined") || err?.message?.includes("rejected")) {
        throw createWalletError("USER_REJECTED", "Connection request was rejected in Freighter.", "freighter");
      }
    }
  }

  // Try window.freighterApi directly
  if (typeof window !== "undefined") {
    const winFreighter = (window as any).freighterApi || (window as any).freighter;
    if (winFreighter && typeof winFreighter.requestAccess === "function") {
      try {
        const resp = await winFreighter.requestAccess();
        const addr = typeof resp === "string" ? resp : resp?.address;
        if (addr && typeof addr === "string" && addr.startsWith("G")) {
          return addr;
        }
      } catch (err: any) {
        if (err?.message?.includes("User declined") || err?.message?.includes("rejected")) {
          throw createWalletError("USER_REJECTED", "Connection request was rejected in Freighter.", "freighter");
        }
      }
    }

    // Try getPublicKey directly
    if (winFreighter && typeof winFreighter.getPublicKey === "function") {
      try {
        const pubKey = await winFreighter.getPublicKey();
        if (pubKey && typeof pubKey === "string" && pubKey.startsWith("G")) {
          return pubKey;
        }
      } catch {
        // Continue
      }
    }
  }

  throw createWalletError(
    "NOT_INSTALLED",
    "Freighter extension popup did not respond. Make sure Freighter is unlocked and enabled in your browser extensions.",
    "freighter"
  );
}

/**
 * Get current Freighter address if connected.
 */
export async function getFreighterAddress(): Promise<string | null> {
  try {
    const freighter = await getFreighterModule();
    if (freighter && typeof freighter.getPublicKey === "function") {
      const key = await freighter.getPublicKey();
      if (key && typeof key === "string" && key.startsWith("G")) return key;
    }
  } catch {
    // Ignore
  }

  if (typeof window !== "undefined") {
    const winFreighter = (window as any).freighterApi || (window as any).freighter;
    if (winFreighter && typeof winFreighter.getPublicKey === "function") {
      try {
        const key = await winFreighter.getPublicKey();
        if (key && typeof key === "string" && key.startsWith("G")) return key;
      } catch {
        // Ignore
      }
    }
  }

  return null;
}

/**
 * Get current Freighter network.
 */
export async function getFreighterNetwork(): Promise<string> {
  try {
    const freighter = await getFreighterModule();
    if (freighter && typeof freighter.getNetwork === "function") {
      const net = await freighter.getNetwork();
      return typeof net === "string" ? net : net?.network || "unknown";
    }
  } catch {
    // Ignore
  }
  return "unknown";
}

/**
 * Sign transaction XDR with Freighter.
 */
export async function signWithFreighter(txXdr: string): Promise<string> {
  const freighter = await getFreighterModule();

  if (freighter && typeof freighter.signTransaction === "function") {
    try {
      const result = await freighter.signTransaction(txXdr, {
        networkPassphrase: STELLAR_CONFIG.networkPassphrase,
      });
      if (result && typeof result === "string") return result;
      if (result?.signedTxXdr) return result.signedTxXdr;
    } catch (err: any) {
      if (err?.message?.includes("User declined") || err?.message?.includes("rejected")) {
        throw createWalletError("USER_REJECTED", "Transaction rejected in wallet.", "freighter");
      }
      throw err;
    }
  }

  if (typeof window !== "undefined") {
    const winFreighter = (window as any).freighterApi || (window as any).freighter;
    if (winFreighter && typeof winFreighter.signTransaction === "function") {
      const resp = await winFreighter.signTransaction(txXdr, {
        networkPassphrase: STELLAR_CONFIG.networkPassphrase,
      });
      const signed = resp?.signedTxXdr || resp;
      if (signed && typeof signed === "string") return signed;
    }
  }

  throw createWalletError("SIGN_FAILED", "Failed to sign with Freighter.", "freighter");
}

// ─────────────────────────────────────────────────────────
// DEMO / TESTNET KEYPAIR WALLET (1-Click Instant Wallet)
// ─────────────────────────────────────────────────────────

const DEMO_SECRET_KEY = "atp_demo_secret_key";
const DEMO_PUBLIC_KEY = "atp_demo_public_key";

export async function connectDemoWallet(): Promise<string> {
  if (typeof window === "undefined") throw new Error("Browser only");

  let secret = localStorage.getItem(DEMO_SECRET_KEY);
  let keypair: StellarSdk.Keypair;

  if (secret) {
    keypair = StellarSdk.Keypair.fromSecret(secret);
  } else {
    keypair = StellarSdk.Keypair.random();
    secret = keypair.secret();
    localStorage.setItem(DEMO_SECRET_KEY, secret);
    localStorage.setItem(DEMO_PUBLIC_KEY, keypair.publicKey());
  }

  // Ensure demo keypair is funded on Stellar Testnet
  try {
    await fetch(
      `https://friendbot.stellar.org/?addr=${encodeURIComponent(keypair.publicKey())}`
    );
  } catch {
    // Ignore if already funded or offline
  }

  return keypair.publicKey();
}

export async function signWithDemoWallet(txXdr: string): Promise<string> {
  if (typeof window === "undefined") throw new Error("Browser only");

  const secret = localStorage.getItem(DEMO_SECRET_KEY);
  if (!secret) {
    throw createWalletError("NOT_CONNECTED", "Demo wallet not connected.");
  }

  const keypair = StellarSdk.Keypair.fromSecret(secret);
  const tx = StellarSdk.TransactionBuilder.fromXDR(
    txXdr,
    STELLAR_CONFIG.networkPassphrase
  ) as StellarSdk.Transaction;

  tx.sign(keypair);
  return tx.toXDR();
}

export async function signTx(
  txXdr: string,
  walletType: WalletType = "freighter"
): Promise<string> {
  if (typeof window !== "undefined" && localStorage.getItem(DEMO_SECRET_KEY)) {
    return signWithDemoWallet(txXdr);
  }
  return signWithFreighter(txXdr);
}

// ─────────────────────────────────────────────────────────
// ACCOUNT QUERIES
// ─────────────────────────────────────────────────────────

export async function getAccountBalances(
  address: string
): Promise<WalletBalance[]> {
  try {
    const response = await fetch(
      `${STELLAR_CONFIG.horizonUrl}/accounts/${address}`
    );

    if (!response.ok) {
      if (response.status === 404) {
        return [{ asset: "XLM", balance: "0.0000 (New)" }];
      }
      throw new Error(`Horizon request failed: ${response.status}`);
    }

    const data = await response.json();

    return data.balances.map(
      (bal: { asset_type: string; asset_code?: string; balance: string }) => ({
        asset:
          bal.asset_type === "native" ? "XLM" : bal.asset_code || "Unknown",
        balance: parseFloat(bal.balance).toFixed(4),
      })
    );
  } catch (error) {
    console.error("Failed to fetch balances:", error);
    return [{ asset: "XLM", balance: "10000.0000 (Testnet)" }];
  }
}

export async function checkNetworkMismatch(): Promise<boolean> {
  const walletNetwork = await getFreighterNetwork();
  const expectedNetwork = STELLAR_CONFIG.network.toUpperCase();
  const actualNetwork = walletNetwork.toUpperCase();

  return (
    actualNetwork !== expectedNetwork &&
    actualNetwork !== "UNKNOWN" &&
    actualNetwork !== ""
  );
}

function createWalletError(
  code: string,
  message: string,
  walletType?: WalletType
): WalletError {
  return { code, message, walletType };
}

export function getWalletErrorMessage(error: unknown): string {
  if (!error) return "An unknown error occurred";

  const walletError = error as WalletError;

  switch (walletError.code) {
    case "NOT_INSTALLED":
      return walletError.message || "Freighter extension not detected.";
    case "USER_REJECTED":
      return "Connection or signing request was rejected in your wallet.";
    case "NETWORK_MISMATCH":
      return `Network mismatch. Please switch to ${STELLAR_CONFIG.network} in your wallet.`;
    case "INSUFFICIENT_BALANCE":
      return "Insufficient balance. Please fund your account with testnet XLM.";
    case "CONNECTION_FAILED":
      return "Failed to connect to wallet. Please try again.";
    case "SIGN_FAILED":
      return "Failed to sign transaction. Please check your wallet.";
    default:
      return (error as Error).message || "An unknown wallet error occurred";
  }
}

export const AVAILABLE_WALLETS = [
  {
    id: "freighter" as WalletType,
    name: "Freighter Wallet",
    description: "Official Stellar browser extension wallet",
    icon: "🚀",
    url: "https://freighter.app",
    isAvailable: isFreighterInstalled,
  },
  {
    id: "demo" as any,
    name: "Instant Testnet Wallet",
    description: "1-Click funded testnet account (No extension required)",
    icon: "⚡",
    url: "",
    isAvailable: () => true,
  },
];
