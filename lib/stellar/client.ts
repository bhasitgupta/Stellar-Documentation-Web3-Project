// ═══════════════════════════════════════════════════════════════
// Soroban RPC Client & Transaction Utilities
// ═══════════════════════════════════════════════════════════════

import * as StellarSdk from "@stellar/stellar-sdk";
import { STELLAR_CONFIG, TX_CONFIG, CONTRACT_ID } from "./config";

const { rpc: SorobanRpc } = StellarSdk;

/**
 * Create a Soroban RPC server instance.
 */
export function getRpcServer(): StellarSdk.rpc.Server {
  return new SorobanRpc.Server(STELLAR_CONFIG.rpcUrl, {
    allowHttp: STELLAR_CONFIG.rpcUrl.startsWith("http://"),
  });
}

/**
 * Get a Horizon server instance for account queries.
 */
export function getHorizonServer(): StellarSdk.Horizon.Server {
  return new StellarSdk.Horizon.Server(STELLAR_CONFIG.horizonUrl);
}

/**
 * Load a Stellar account from the network.
 */
export async function loadAccount(
  publicKey: string
): Promise<StellarSdk.Account> {
  const server = getRpcServer();
  try {
    const account = await server.getAccount(publicKey);
    return new StellarSdk.Account(account.accountId(), account.sequenceNumber());
  } catch (err: any) {
    if (STELLAR_CONFIG.network === "testnet") {
      try {
        console.log(`Funding account ${publicKey} via Friendbot...`);
        const friendbotRes = await fetch(
          `https://friendbot.stellar.org/?addr=${encodeURIComponent(publicKey)}`
        );
        if (friendbotRes.ok) {
          await new Promise((r) => setTimeout(r, 1500));
          const fundedAccount = await server.getAccount(publicKey);
          return new StellarSdk.Account(
            fundedAccount.accountId(),
            fundedAccount.sequenceNumber()
          );
        }
      } catch (friendbotErr) {
        console.warn("Friendbot auto-funding failed:", friendbotErr);
      }
    }
    throw err;
  }
}

/**
 * Build a Soroban contract invocation transaction.
 */
export async function buildContractTx(
  sourcePublicKey: string,
  method: string,
  args: StellarSdk.xdr.ScVal[]
): Promise<StellarSdk.Transaction> {
  const server = getRpcServer();
  const account = await loadAccount(sourcePublicKey);

  const contract = new StellarSdk.Contract(CONTRACT_ID);

  const tx = new StellarSdk.TransactionBuilder(account, {
    fee: TX_CONFIG.baseFee,
    networkPassphrase: STELLAR_CONFIG.networkPassphrase,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(TX_CONFIG.timeout)
    .build();

  // Simulate to get the prepared transaction
  const simulated = await server.simulateTransaction(tx);

  if (StellarSdk.rpc.Api.isSimulationError(simulated)) {
    throw new Error(
      `Simulation failed: ${(simulated as StellarSdk.rpc.Api.SimulateTransactionErrorResponse).error}`
    );
  }

  // Assemble the transaction with the simulation result
  const prepared = StellarSdk.rpc.assembleTransaction(
    tx,
    simulated as StellarSdk.rpc.Api.SimulateTransactionSuccessResponse
  ).build();

  return prepared;
}

/**
 * Submit a signed transaction and wait for confirmation.
 */
export async function submitTransaction(
  signedTxXdr: string
): Promise<StellarSdk.rpc.Api.GetTransactionResponse> {
  const server = getRpcServer();
  const tx = StellarSdk.TransactionBuilder.fromXDR(
    signedTxXdr,
    STELLAR_CONFIG.networkPassphrase
  );

  const response = await server.sendTransaction(tx);

  if (response.status === "ERROR") {
    throw new Error(`Transaction submission failed: ${response.status}`);
  }

  // Poll for transaction completion
  let attempts = 0;
  const maxAttempts = 30;

  while (attempts < maxAttempts) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    try {
      const getResponse = await server.getTransaction(response.hash);
      if (getResponse.status === StellarSdk.rpc.Api.GetTransactionStatus.SUCCESS) {
        return getResponse;
      }
      if (getResponse.status === StellarSdk.rpc.Api.GetTransactionStatus.FAILED) {
        throw new Error("Transaction failed on-chain");
      }
    } catch (err: any) {
      if (err?.message?.includes("failed on-chain")) throw err;
      
      // Direct JSON-RPC fallback polling if SDK parser encounters unknown XDR enum
      try {
        const rawRes = await fetch(STELLAR_CONFIG.rpcUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "getTransaction",
            params: { hash: response.hash },
          }),
        });
        const data = await rawRes.json();
        if (data.result?.status === "SUCCESS") {
          let returnValue = undefined;
          if (data.result.returnValue) {
            returnValue = data.result.returnValue;
          }
          return {
            status: StellarSdk.rpc.Api.GetTransactionStatus.SUCCESS,
            hash: response.hash,
            returnValue,
          } as any;
        }
        if (data.result?.status === "FAILED") {
          throw new Error("Transaction failed on-chain");
        }
      } catch (jsonErr: any) {
        if (jsonErr?.message?.includes("failed on-chain")) throw jsonErr;
      }
    }
    attempts++;
  }

  throw new Error("Transaction not found after maximum polling attempts");
}

/**
 * Execute a read-only contract call (simulation only, no submission).
 */
export async function simulateContractCall(
  sourcePublicKey: string,
  method: string,
  args: StellarSdk.xdr.ScVal[]
): Promise<StellarSdk.xdr.ScVal> {
  const server = getRpcServer();
  const account = await loadAccount(sourcePublicKey);
  const contract = new StellarSdk.Contract(CONTRACT_ID);

  const tx = new StellarSdk.TransactionBuilder(account, {
    fee: TX_CONFIG.baseFee,
    networkPassphrase: STELLAR_CONFIG.networkPassphrase,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(TX_CONFIG.timeout)
    .build();

  const simulated = await server.simulateTransaction(tx);

  if (StellarSdk.rpc.Api.isSimulationError(simulated)) {
    throw new Error(
      `Simulation failed: ${(simulated as StellarSdk.rpc.Api.SimulateTransactionErrorResponse).error}`
    );
  }

  const successResult =
    simulated as StellarSdk.rpc.Api.SimulateTransactionSuccessResponse;

  if (!successResult.result) {
    throw new Error("Simulation returned no result");
  }

  return successResult.result.retval;
}

/**
 * Helper: Convert string to Soroban ScVal.
 */
export function toScString(value: string): StellarSdk.xdr.ScVal {
  return StellarSdk.nativeToScVal(value, { type: "string" });
}

/**
 * Helper: Convert address to Soroban ScVal.
 */
export function toScAddress(address: string): StellarSdk.xdr.ScVal {
  return new StellarSdk.Address(address).toScVal();
}

/**
 * Helper: Convert u64 number to Soroban ScVal.
 */
export function toScU64(value: number): StellarSdk.xdr.ScVal {
  return StellarSdk.nativeToScVal(value, { type: "u64" });
}

/**
 * Helper: Convert u32 number to Soroban ScVal.
 */
export function toScU32(value: number): StellarSdk.xdr.ScVal {
  return StellarSdk.nativeToScVal(value, { type: "u32" });
}

/**
 * Helper: Convert a contract enum to ScVal.
 * Soroban enums with no values are stored as ScVal symbols.
 */
export function toScEnum(
  enumName: string
): StellarSdk.xdr.ScVal {
  return StellarSdk.xdr.ScVal.scvVec([
    StellarSdk.nativeToScVal(enumName, { type: "symbol" }),
  ]);
}

/**
 * Helper: Decode an ScVal to a native JS value.
 */
export function fromScVal(scVal: StellarSdk.xdr.ScVal): unknown {
  return StellarSdk.scValToNative(scVal);
}

/**
 * Get the XDR of a transaction for wallet signing.
 */
export function txToXdr(tx: StellarSdk.Transaction): string {
  return tx.toXDR();
}
