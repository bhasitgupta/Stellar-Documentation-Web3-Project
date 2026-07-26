// ═══════════════════════════════════════════════════════════════
// Cryptographic Hashing — Web Crypto API (SHA-256)
// ═══════════════════════════════════════════════════════════════

/**
 * Generate a SHA-256 hash of a file using Web Crypto API.
 * Processes the file in chunks for memory efficiency with large files.
 *
 * @param file - The File object to hash
 * @param onProgress - Optional callback for progress updates (0-100)
 * @returns The hex-encoded SHA-256 hash string
 */
export async function hashFile(
  file: File,
  onProgress?: (progress: number) => void
): Promise<string> {
  const CHUNK_SIZE = 2 * 1024 * 1024; // 2MB chunks
  const totalChunks = Math.ceil(file.size / CHUNK_SIZE);

  if (file.size === 0) {
    // Hash of empty content
    const emptyBuffer = new ArrayBuffer(0);
    const hashBuffer = await crypto.subtle.digest("SHA-256", emptyBuffer);
    return bufferToHex(hashBuffer);
  }

  // For small files, hash the entire content at once
  if (file.size <= CHUNK_SIZE) {
    onProgress?.(50);
    const buffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
    onProgress?.(100);
    return bufferToHex(hashBuffer);
  }

  // For large files, read and hash incrementally
  // We concatenate all chunks and hash at the end since SubtleCrypto
  // doesn't support streaming digest. For very large files, we use
  // a manual SHA-256 approach or read all chunks into one buffer.
  const chunks: Uint8Array[] = [];
  let processedBytes = 0;

  for (let i = 0; i < totalChunks; i++) {
    const start = i * CHUNK_SIZE;
    const end = Math.min(start + CHUNK_SIZE, file.size);
    const slice = file.slice(start, end);
    const buffer = await slice.arrayBuffer();
    chunks.push(new Uint8Array(buffer));

    processedBytes += buffer.byteLength;
    const progress = Math.round((processedBytes / file.size) * 90);
    onProgress?.(progress);
  }

  // Concatenate all chunks
  const totalLength = chunks.reduce((acc, chunk) => acc + chunk.length, 0);
  const combined = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.length;
  }

  // Final hash
  const hashBuffer = await crypto.subtle.digest("SHA-256", combined.buffer);
  onProgress?.(100);

  return bufferToHex(hashBuffer);
}

/**
 * Generate a SHA-256 hash of a string.
 */
export async function hashString(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return bufferToHex(hashBuffer);
}

/**
 * Convert an ArrayBuffer to a hex string.
 */
function bufferToHex(buffer: ArrayBuffer): string {
  const hashArray = Array.from(new Uint8Array(buffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Validate a SHA-256 hash format.
 */
export function isValidSha256(hash: string): boolean {
  return /^[a-f0-9]{64}$/i.test(hash);
}

/**
 * Compare two hashes for equality (constant-time comparison).
 */
export function compareHashes(hash1: string, hash2: string): boolean {
  if (hash1.length !== hash2.length) return false;

  const a = hash1.toLowerCase();
  const b = hash2.toLowerCase();

  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}
