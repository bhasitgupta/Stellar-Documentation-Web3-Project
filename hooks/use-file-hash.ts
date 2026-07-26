// ═══════════════════════════════════════════════════════════════
// useFileHash Hook — Client-side file hashing with progress
// ═══════════════════════════════════════════════════════════════

"use client";

import { useState, useCallback } from "react";
import { hashFile } from "@/lib/crypto/hash";

export function useFileHash() {
  const [hash, setHash] = useState<string>("");
  const [isHashing, setIsHashing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const generateHash = useCallback(async (file: File): Promise<string> => {
    setIsHashing(true);
    setProgress(0);
    setError(null);

    try {
      const fileHash = await hashFile(file, (p) => setProgress(p));
      setHash(fileHash);
      return fileHash;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Hash generation failed";
      setError(message);
      throw err;
    } finally {
      setIsHashing(false);
    }
  }, []);

  const reset = useCallback(() => {
    setHash("");
    setIsHashing(false);
    setProgress(0);
    setError(null);
  }, []);

  return {
    hash,
    isHashing,
    progress,
    error,
    generateHash,
    reset,
  };
}
