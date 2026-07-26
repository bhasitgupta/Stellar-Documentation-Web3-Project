// ═══════════════════════════════════════════════════════════════
// Stellar Configuration — Single source of truth
// ═══════════════════════════════════════════════════════════════
// To update the deployed contract, change ONLY the CONTRACT_ID below.

/**
 * The deployed Soroban smart contract ID.
 * Replace this single value after manual contract deployment.
 */
export const CONTRACT_ID: string =
  process.env.NEXT_PUBLIC_CONTRACT_ID ||
  "CBATE7IWHHRLAORUEEYZ2B2PWAXWWO3GQ6OPWAMFEA7VQESCN57GBUFE";

/**
 * Stellar network configuration.
 */
export const STELLAR_CONFIG = {
  /** RPC endpoint for Soroban */
  rpcUrl:
    process.env.NEXT_PUBLIC_STELLAR_RPC_URL ||
    "https://soroban-testnet.stellar.org",

  /** Network passphrase */
  networkPassphrase:
    process.env.NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE ||
    "Test SDF Network ; September 2015",

  /** Network identifier */
  network: process.env.NEXT_PUBLIC_STELLAR_NETWORK || "testnet",

  /** Horizon API endpoint */
  horizonUrl:
    process.env.NEXT_PUBLIC_STELLAR_HORIZON_URL ||
    "https://horizon-testnet.stellar.org",

  /** Block explorer base URL */
  explorerUrl:
    process.env.NEXT_PUBLIC_STELLAR_EXPLORER_URL ||
    "https://stellar.expert/explorer/testnet",
} as const;

/**
 * Transaction configuration.
 */
export const TX_CONFIG = {
  /** Base fee in stroops (100 stroops = 0.00001 XLM) */
  baseFee: "100",

  /** Transaction timeout in seconds */
  timeout: 30,

  /** Number of retries for failed submissions */
  maxRetries: 3,

  /** Delay between retries in milliseconds */
  retryDelay: 2000,
} as const;

/**
 * Contract method names — must match the Soroban contract.
 */
export const CONTRACT_METHODS = {
  INITIALIZE: "initialize",
  REGISTER_PASSPORT: "register_passport",
  VERIFY_DOCUMENT: "verify_document",
  UPDATE_VERSION: "update_version",
  REVOKE_PASSPORT: "revoke_passport",
  MARK_EXPIRED: "mark_expired",
  GET_PASSPORT: "get_passport",
  GET_PASSPORT_BY_HASH: "get_passport_by_hash",
  GET_USER_PASSPORTS: "get_user_passports",
  GET_TOTAL_PASSPORTS: "get_total_passports",
  GET_TOTAL_VERIFICATIONS: "get_total_verifications",
  GET_VERIFICATION_COUNT: "get_verification_count",
  GET_ADMIN: "get_admin",
  GET_VERSION_CHAIN: "get_version_chain",
} as const;

/**
 * Event topic names emitted by the contract.
 */
export const CONTRACT_EVENTS = {
  INIT: "init",
  REGISTER: "register",
  VERIFY: "verify",
  VERSION: "version",
  REVOKE: "revoke",
  EXPIRE: "expire",
} as const;
