// ═══════════════════════════════════════════════════════════════
// Smart Contract Interaction Layer
// ═══════════════════════════════════════════════════════════════

import {
  buildContractTx,
  submitTransaction,
  simulateContractCall,
  toScString,
  toScAddress,
  toScU64,
  toScEnum,
  fromScVal,
  txToXdr,
} from "./client";
import { CONTRACT_METHODS, STELLAR_CONFIG } from "./config";
import type {
  Passport,
  DocumentType,
  AiStatus,
  VerificationResult,
} from "@/types";

// ─────────────────────────────────────────────────────────
// TYPE CONVERTERS: Contract ScVal ↔ TypeScript
// ─────────────────────────────────────────────────────────

function parsePassportFromScVal(raw: unknown): Passport {
  const data = raw as Record<string, unknown>;
  return {
    id: Number(data.id),
    fileHash: String(data.file_hash),
    ipfsCid: String(data.ipfs_cid),
    owner: String(data.owner),
    timestamp: Number(data.timestamp),
    docType: String(data.doc_type) as DocumentType,
    aiStatus: String(data.ai_status) as AiStatus,
    status: String(data.status) as string as Passport["status"],
    ocrHash: String(data.ocr_hash),
    version: Number(data.version),
    prevVersionId: Number(data.prev_version_id),
    verificationCount: Number(data.verification_count),
    lastVerified: Number(data.last_verified),
  };
}

// ─────────────────────────────────────────────────────────
// WRITE OPERATIONS (Require wallet signing)
// ─────────────────────────────────────────────────────────

/**
 * Build an initialization transaction for the contract.
 */
export async function buildInitializeTx(
  adminAddress: string
): Promise<string> {
  const tx = await buildContractTx(
    adminAddress,
    CONTRACT_METHODS.INITIALIZE,
    [toScAddress(adminAddress)]
  );
  return txToXdr(tx);
}

/**
 * Register a new document passport on Soroban.
 * Returns the unsigned transaction XDR for wallet signing.
 */
export async function buildRegisterPassportTx(
  ownerAddress: string,
  fileHash: string,
  ipfsCid: string,
  docType: DocumentType,
  aiStatus: AiStatus,
  ocrHash: string
): Promise<string> {
  const tx = await buildContractTx(
    ownerAddress,
    CONTRACT_METHODS.REGISTER_PASSPORT,
    [
      toScAddress(ownerAddress),
      toScString(fileHash),
      toScString(ipfsCid),
      toScEnum(docType),
      toScEnum(aiStatus),
      toScString(ocrHash || "none"),
    ]
  );
  return txToXdr(tx);
}

/**
 * Build a verification transaction.
 */
export async function buildVerifyDocumentTx(
  verifierAddress: string,
  fileHash: string
): Promise<string> {
  const tx = await buildContractTx(
    verifierAddress,
    CONTRACT_METHODS.VERIFY_DOCUMENT,
    [toScAddress(verifierAddress), toScString(fileHash)]
  );
  return txToXdr(tx);
}

/**
 * Build a version update transaction.
 */
export async function buildUpdateVersionTx(
  ownerAddress: string,
  passportId: number,
  newFileHash: string,
  newIpfsCid: string,
  newOcrHash: string
): Promise<string> {
  const tx = await buildContractTx(
    ownerAddress,
    CONTRACT_METHODS.UPDATE_VERSION,
    [
      toScAddress(ownerAddress),
      toScU64(passportId),
      toScString(newFileHash),
      toScString(newIpfsCid),
      toScString(newOcrHash || "none"),
    ]
  );
  return txToXdr(tx);
}

/**
 * Build a revocation transaction.
 */
export async function buildRevokePassportTx(
  ownerAddress: string,
  passportId: number
): Promise<string> {
  const tx = await buildContractTx(
    ownerAddress,
    CONTRACT_METHODS.REVOKE_PASSPORT,
    [toScAddress(ownerAddress), toScU64(passportId)]
  );
  return txToXdr(tx);
}

/**
 * Submit a signed transaction and return the result.
 */
export async function submitSignedTx(signedXdr: string): Promise<{
  hash: string;
  result: unknown;
}> {
  const response = await submitTransaction(signedXdr);

  let result: unknown = null;
  if ("returnValue" in response && response.returnValue) {
    result = fromScVal(response.returnValue);
  }

  return {
    hash: "hash" in response ? String(response.hash) : "",
    result,
  };
}

// ─────────────────────────────────────────────────────────
// READ OPERATIONS (Simulation only — no signing needed)
// ─────────────────────────────────────────────────────────

/**
 * Read a passport by ID from the contract.
 * Uses a dummy source account for simulation.
 */
export async function getPassport(
  passportId: number,
  sourceAddress?: string
): Promise<Passport> {
  const source =
    sourceAddress || "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";

  try {
    const result = await simulateContractCall(
      source,
      CONTRACT_METHODS.GET_PASSPORT,
      [toScU64(passportId)]
    );
    return parsePassportFromScVal(fromScVal(result));
  } catch (error) {
    throw new Error(
      `Failed to get passport #${passportId}: ${error instanceof Error ? error.message : "Unknown error"}`
    );
  }
}

/**
 * Get a passport by its file hash.
 */
export async function getPassportByHash(
  fileHash: string,
  sourceAddress?: string
): Promise<Passport> {
  const source =
    sourceAddress || "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";

  try {
    const result = await simulateContractCall(
      source,
      CONTRACT_METHODS.GET_PASSPORT_BY_HASH,
      [toScString(fileHash)]
    );
    return parsePassportFromScVal(fromScVal(result));
  } catch (error) {
    throw new Error(
      `Failed to get passport by hash: ${error instanceof Error ? error.message : "Unknown error"}`
    );
  }
}

/**
 * Get all passport IDs owned by a wallet address.
 */
export async function getUserPassports(
  ownerAddress: string
): Promise<number[]> {
  try {
    const result = await simulateContractCall(
      ownerAddress,
      CONTRACT_METHODS.GET_USER_PASSPORTS,
      [toScAddress(ownerAddress)]
    );
    const raw = fromScVal(result);
    return Array.isArray(raw) ? raw.map(Number) : [];
  } catch (error) {
    throw new Error(
      `Failed to get user passports: ${error instanceof Error ? error.message : "Unknown error"}`
    );
  }
}

/**
 * Get the total number of registered passports.
 */
export async function getTotalPassports(
  sourceAddress?: string
): Promise<number> {
  const source =
    sourceAddress || "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";

  try {
    const result = await simulateContractCall(
      source,
      CONTRACT_METHODS.GET_TOTAL_PASSPORTS,
      []
    );
    return Number(fromScVal(result));
  } catch {
    return 0;
  }
}

/**
 * Get the total number of verifications performed.
 */
export async function getTotalVerifications(
  sourceAddress?: string
): Promise<number> {
  const source =
    sourceAddress || "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";

  try {
    const result = await simulateContractCall(
      source,
      CONTRACT_METHODS.GET_TOTAL_VERIFICATIONS,
      []
    );
    return Number(fromScVal(result));
  } catch {
    return 0;
  }
}

/**
 * Get the verification count for a specific passport.
 */
export async function getVerificationCount(
  passportId: number,
  sourceAddress?: string
): Promise<number> {
  const source =
    sourceAddress || "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";

  try {
    const result = await simulateContractCall(
      source,
      CONTRACT_METHODS.GET_VERIFICATION_COUNT,
      [toScU64(passportId)]
    );
    return Number(fromScVal(result));
  } catch {
    return 0;
  }
}

/**
 * Get the version chain for a passport.
 */
export async function getVersionChain(
  passportId: number,
  sourceAddress?: string
): Promise<Passport[]> {
  const source =
    sourceAddress || "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";

  try {
    const result = await simulateContractCall(
      source,
      CONTRACT_METHODS.GET_VERSION_CHAIN,
      [toScU64(passportId)]
    );
    const raw = fromScVal(result);
    if (Array.isArray(raw)) {
      return raw.map(parsePassportFromScVal);
    }
    return [];
  } catch (error) {
    throw new Error(
      `Failed to get version chain: ${error instanceof Error ? error.message : "Unknown error"}`
    );
  }
}
