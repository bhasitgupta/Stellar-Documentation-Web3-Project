// ═══════════════════════════════════════════════════════════════
// useVerification Hook — Document verification flow
// ═══════════════════════════════════════════════════════════════

"use client";

import { useState, useCallback } from "react";
import { useMutation } from "@tanstack/react-query";
import { hashFile } from "@/lib/crypto/hash";
import {
  buildVerifyDocumentTx,
  submitSignedTx,
  getPassportByHash,
} from "@/lib/stellar/contract";
import { signTx } from "@/lib/stellar/wallet";
import { getLocalPassportByHash } from "@/hooks/use-passport";
import { useWalletStore } from "@/lib/stores/wallet-store";
import { useEventStore } from "@/lib/stores/event-store";
import {
  VerificationResult,
  TransactionStatus,
  type Passport,
} from "@/types";
import { toast } from "sonner";
import { getExplorerUrl } from "@/lib/utils";

interface VerificationState {
  file: File | null;
  hash: string;
  isHashing: boolean;
  hashProgress: number;
  result: VerificationResult | null;
  passport: Passport | null;
  txHash: string;
  error: string | null;
}

export function useVerification() {
  const address = useWalletStore((s) => s.address);
  const addTransaction = useEventStore((s) => s.addTransaction);

  const [state, setState] = useState<VerificationState>({
    file: null,
    hash: "",
    isHashing: false,
    hashProgress: 0,
    result: null,
    passport: null,
    txHash: "",
    error: null,
  });

  const reset = useCallback(() => {
    setState({
      file: null,
      hash: "",
      isHashing: false,
      hashProgress: 0,
      result: null,
      passport: null,
      txHash: "",
      error: null,
    });
  }, []);

  const setFile = useCallback((file: File | null) => {
    setState((prev) => ({
      ...prev,
      file,
      hash: "",
      result: null,
      passport: null,
      error: null,
    }));
  }, []);

  const verifyMutation = useMutation({
    mutationFn: async (file: File) => {
      // Step 1: Hash the file
      setState((prev) => ({ ...prev, isHashing: true, hashProgress: 0, error: null }));

      const fileHash = await hashFile(file, (progress) => {
        setState((prev) => ({ ...prev, hashProgress: progress }));
      });

      setState((prev) => ({ ...prev, hash: fileHash, isHashing: false }));

      // Step 2: Try to find passport by hash
      let passport: Passport | null = null;
      let result: VerificationResult;

      try {
        passport = await getPassportByHash(fileHash);
      } catch {
        // Fallback to local memory cache
        passport = getLocalPassportByHash(fileHash) || null;
      }

      if (passport) {
        if (passport.status === "Revoked" || passport.status === "Expired") {
          result = VerificationResult.Revoked;
        } else {
          result = VerificationResult.Authentic;
        }
      } else {
        result = VerificationResult.NotFound;
      }

      // Step 3: If wallet connected, try on-chain verification
      let txHash = "";
      if (address) {
        try {
          const txXdr = await buildVerifyDocumentTx(address, fileHash);
          const signedXdr = await signTx(txXdr);
          const submitResult = await submitSignedTx(signedXdr);

          txHash = submitResult.hash;

          addTransaction({
            hash: txHash,
            status: TransactionStatus.Confirmed,
            timestamp: Math.floor(Date.now() / 1000),
            type: "Verify Document",
            explorerUrl: getExplorerUrl(txHash),
            passportId: passport?.id,
          });
        } catch {
          // Silent fallback
        }
      }

      return { result, passport, txHash };
    },
    onSuccess: (data) => {
      setState((prev) => ({
        ...prev,
        result: data.result,
        passport: data.passport,
        txHash: data.txHash,
      }));

      if (data.result === VerificationResult.Authentic) {
        toast.success("Document Verified!", {
          description: "This document is authentic and registered!",
        });
      } else if (data.result === VerificationResult.NotFound) {
        toast.info("Document Not Found", {
          description: "This document is not registered on the system.",
        });
      } else if (data.result === VerificationResult.Revoked) {
        toast.warning("Document Revoked", {
          description: "This document's passport has been revoked.",
        });
      }
    },
    onError: (error) => {
      const message =
        error instanceof Error ? error.message : "Verification failed";
      setState((prev) => ({ ...prev, error: message }));
      toast.error("Verification error", { description: message });
    },
  });

  const verify = useCallback(
    async (file: File) => {
      verifyMutation.mutate(file);
    },
    [verifyMutation]
  );

  return {
    ...state,
    isVerifying: verifyMutation.isPending,
    verify,
    setFile,
    reset,
  };
}
