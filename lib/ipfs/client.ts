// ═══════════════════════════════════════════════════════════════
// IPFS Integration via Pinata
// ═══════════════════════════════════════════════════════════════

/**
 * Get headers for Pinata API requests (supports JWT or API Key + Secret).
 */
function getPinataHeaders(): Record<string, string> {
  const jwt =
    process.env.NEXT_PUBLIC_PINATA_JWT || process.env.PINATA_JWT;
  const apiKey = process.env.PINATA_API_KEY;
  const apiSecret = process.env.PINATA_API_SECRET;

  if (jwt && jwt !== "YOUR_PINATA_JWT") {
    return {
      Authorization: `Bearer ${jwt}`,
    };
  }

  if (apiKey && apiSecret && apiKey !== "YOUR_PINATA_API_KEY") {
    return {
      pinata_api_key: apiKey,
      pinata_secret_api_key: apiSecret,
    };
  }

  return {};
}

/**
 * Upload a file to IPFS via Pinata's API.
 *
 * @param file - The File object to upload
 * @param metadata - Optional metadata to attach to the pin
 * @param onProgress - Optional progress callback (0-100)
 * @returns The IPFS CID (Content Identifier)
 */
export async function uploadToIPFS(
  file: File,
  metadata?: Record<string, string>,
  onProgress?: (progress: number) => void
): Promise<string> {
  const headers = getPinataHeaders();

  if (Object.keys(headers).length === 0) {
    // Demo mode fallback if no credentials set
    console.warn("IPFS: No Pinata credentials configured, returning mock CID");
    onProgress?.(100);
    return `QmDemo${Date.now().toString(36)}${Math.random().toString(36).substring(2, 10)}`;
  }

  const formData = new FormData();
  formData.append("file", file);

  if (metadata) {
    const pinataMetadata = JSON.stringify({
      name: file.name,
      keyvalues: metadata,
    });
    formData.append("pinataMetadata", pinataMetadata);
  }

  const pinataOptions = JSON.stringify({
    cidVersion: 1,
  });
  formData.append("pinataOptions", pinataOptions);

  onProgress?.(20);

  try {
    const response = await fetch(
      "https://api.pinata.cloud/pinning/pinFileToIPFS",
      {
        method: "POST",
        headers,
        body: formData,
      }
    );

    onProgress?.(80);

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      throw new Error(
        `IPFS upload failed: ${response.status} ${errorData?.error || response.statusText}`
      );
    }

    const data = await response.json();
    onProgress?.(100);

    return data.IpfsHash;
  } catch (error) {
    throw new Error(
      `IPFS upload failed: ${error instanceof Error ? error.message : "Unknown error"}`
    );
  }
}

/**
 * Upload JSON metadata to IPFS via Pinata.
 */
export async function uploadJsonToIPFS(
  json: Record<string, unknown>,
  name: string
): Promise<string> {
  const headers = getPinataHeaders();

  if (Object.keys(headers).length === 0) {
    console.warn("IPFS: No Pinata credentials configured, returning mock CID");
    return `QmJsonDemo${Date.now().toString(36)}`;
  }

  try {
    const response = await fetch(
      "https://api.pinata.cloud/pinning/pinJSONToIPFS",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify({
          pinataContent: json,
          pinataMetadata: {
            name,
          },
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`IPFS JSON upload failed: ${response.status}`);
    }

    const data = await response.json();
    return data.IpfsHash;
  } catch (error) {
    throw new Error(
      `IPFS JSON upload failed: ${error instanceof Error ? error.message : "Unknown error"}`
    );
  }
}

/**
 * Get the IPFS gateway URL for a given CID.
 */
export function getIPFSUrl(cid: string): string {
  const gateway =
    process.env.NEXT_PUBLIC_PINATA_GATEWAY_URL ||
    "https://gateway.pinata.cloud/ipfs";
  return `${gateway}/${cid}`;
}

/**
 * Check if an IPFS CID is reachable (ping the gateway).
 */
export async function checkIPFSAvailability(cid: string): Promise<boolean> {
  try {
    const url = getIPFSUrl(cid);
    const response = await fetch(url, {
      method: "HEAD",
      signal: AbortSignal.timeout(10000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Validate an IPFS CID format (basic check for CIDv0 or CIDv1).
 */
export function isValidCID(cid: string): boolean {
  // CIDv0: starts with Qm, 46 chars
  if (/^Qm[a-zA-Z0-9]{44}$/.test(cid)) return true;
  // CIDv1: starts with b, variable length base32
  if (/^b[a-z2-7]{50,}$/i.test(cid)) return true;
  // Loose match for other CID formats
  if (cid.length >= 10 && /^[a-zA-Z0-9]+$/.test(cid)) return true;
  return false;
}
