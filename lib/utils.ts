import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge Tailwind classes with clsx for conditional class names.
 * This is the standard shadcn/ui utility.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Truncate a wallet address for display: GABCD...WXYZ
 */
export function truncateAddress(address: string, chars = 4): string {
  if (!address) return "";
  if (address.length <= chars * 2 + 3) return address;
  return `${address.slice(0, chars + 1)}...${address.slice(-chars)}`;
}

/**
 * Truncate a hash for display: a1b2c3...x7y8z9
 */
export function truncateHash(hash: string, chars = 8): string {
  if (!hash) return "";
  if (hash.length <= chars * 2 + 3) return hash;
  return `${hash.slice(0, chars)}...${hash.slice(-chars)}`;
}

/**
 * Format a timestamp (Unix seconds) to a human-readable string.
 */
export function formatTimestamp(timestamp: number): string {
  if (!timestamp) return "Never";
  const date = new Date(timestamp * 1000);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Format a relative time string (e.g., "2 hours ago").
 */
export function formatRelativeTime(timestamp: number): string {
  if (!timestamp) return "Never";
  const now = Math.floor(Date.now() / 1000);
  const diff = now - timestamp;

  if (diff < 60) return "Just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return formatTimestamp(timestamp);
}

/**
 * Format file size in human-readable form.
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

/**
 * Format a number with commas.
 */
export function formatNumber(num: number): string {
  return new Intl.NumberFormat("en-US").format(num);
}

/**
 * Generate a Stellar explorer URL for a transaction.
 */
export function getExplorerUrl(txHash: string): string {
  const baseUrl =
    process.env.NEXT_PUBLIC_STELLAR_EXPLORER_URL ||
    "https://stellar.expert/explorer/testnet";
  return `${baseUrl}/tx/${txHash}`;
}

/**
 * Generate a Stellar explorer URL for an account.
 */
export function getAccountExplorerUrl(address: string): string {
  const baseUrl =
    process.env.NEXT_PUBLIC_STELLAR_EXPLORER_URL ||
    "https://stellar.expert/explorer/testnet";
  return `${baseUrl}/account/${address}`;
}

/**
 * Generate an IPFS gateway URL from a CID.
 */
export function getIpfsUrl(cid: string): string {
  const gateway =
    process.env.NEXT_PUBLIC_PINATA_GATEWAY_URL ||
    "https://gateway.pinata.cloud/ipfs";
  return `${gateway}/${cid}`;
}

/**
 * Delay utility for async operations.
 */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Copy text to clipboard with fallback.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for older browsers
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.left = "-9999px";
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand("copy");
      return true;
    } catch {
      return false;
    } finally {
      document.body.removeChild(textArea);
    }
  }
}

/**
 * Validate a Stellar public key format (G..., 56 chars).
 */
export function isValidStellarAddress(address: string): boolean {
  return /^G[A-Z2-7]{55}$/.test(address);
}

/**
 * Validate a SHA-256 hash format (64 hex chars).
 */
export function isValidHash(hash: string): boolean {
  return /^[a-f0-9]{64}$/i.test(hash);
}

/**
 * Get color class for document type.
 */
export function getDocTypeColor(docType: string): string {
  const colors: Record<string, string> = {
    AiImage: "bg-purple-500/20 text-purple-300 border-purple-500/30",
    Pdf: "bg-red-500/20 text-red-300 border-red-500/30",
    Certificate: "bg-amber-500/20 text-amber-300 border-amber-500/30",
    Contract: "bg-blue-500/20 text-blue-300 border-blue-500/30",
    ResearchPaper: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
    Assignment: "bg-indigo-500/20 text-indigo-300 border-indigo-500/30",
    Resume: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
    Transcript: "bg-teal-500/20 text-teal-300 border-teal-500/30",
    Legal: "bg-slate-500/20 text-slate-300 border-slate-500/30",
    Government: "bg-rose-500/20 text-rose-300 border-rose-500/30",
    License: "bg-orange-500/20 text-orange-300 border-orange-500/30",
    Other: "bg-zinc-500/20 text-zinc-300 border-zinc-500/30",
  };
  return colors[docType] || colors.Other;
}
