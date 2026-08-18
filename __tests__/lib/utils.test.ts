import { describe, it, expect } from "vitest";
import {
  truncateAddress,
  truncateHash,
  formatTimestamp,
  formatRelativeTime,
  formatFileSize,
  formatNumber,
  getExplorerUrl,
  getAccountExplorerUrl,
  getIpfsUrl,
  isValidStellarAddress,
  isValidHash,
  getDocTypeColor,
} from "@/lib/utils";

// ─────────────────────────────────────────────────────────
// truncateAddress
// ─────────────────────────────────────────────────────────

describe("truncateAddress", () => {
  it("returns empty string for empty input", () => {
    expect(truncateAddress("")).toBe("");
  });

  it("returns full string when shorter than truncation threshold", () => {
    expect(truncateAddress("GABCD")).toBe("GABCD");
  });

  it("truncates a standard 56-char Stellar address", () => {
    const addr = "GABCDEFGHIJKLMNOPQRSTUVWXYZ234567ABCDEFGHIJKLMNOPQRSTUV";
    const result = truncateAddress(addr);
    expect(result).toContain("...");
    expect(result.startsWith("GABCD")).toBe(true);
    expect(result.length).toBeLessThan(addr.length);
  });

  it("respects custom char count", () => {
    const addr = "GABCDEFGHIJKLMNOPQRSTUVWXYZ234567ABCDEFGHIJKLMNOPQRSTUV";
    const result = truncateAddress(addr, 6);
    expect(result.startsWith("GABCDEF")).toBe(true);
    expect(result).toContain("...");
  });
});

// ─────────────────────────────────────────────────────────
// truncateHash
// ─────────────────────────────────────────────────────────

describe("truncateHash", () => {
  it("returns empty string for empty input", () => {
    expect(truncateHash("")).toBe("");
  });

  it("returns full string when shorter than threshold", () => {
    expect(truncateHash("abc123")).toBe("abc123");
  });

  it("truncates a 64-char SHA-256 hash", () => {
    const hash =
      "a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2";
    const result = truncateHash(hash);
    expect(result).toContain("...");
    expect(result.startsWith("a1b2c3d4")).toBe(true);
    expect(result.endsWith("e9f0a1b2")).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────
// formatTimestamp
// ─────────────────────────────────────────────────────────

describe("formatTimestamp", () => {
  it('returns "Never" for 0', () => {
    expect(formatTimestamp(0)).toBe("Never");
  });

  it("returns a formatted date string for a valid timestamp", () => {
    // Jan 1, 2024 00:00:00 UTC = 1704067200
    const result = formatTimestamp(1704067200);
    expect(result).toContain("2024");
    expect(result).toContain("Jan");
  });
});

// ─────────────────────────────────────────────────────────
// formatRelativeTime
// ─────────────────────────────────────────────────────────

describe("formatRelativeTime", () => {
  it('returns "Never" for 0', () => {
    expect(formatRelativeTime(0)).toBe("Never");
  });

  it('returns "Just now" for very recent timestamps', () => {
    const now = Math.floor(Date.now() / 1000);
    expect(formatRelativeTime(now - 10)).toBe("Just now");
  });

  it("returns minutes ago for timestamps within the hour", () => {
    const now = Math.floor(Date.now() / 1000);
    const result = formatRelativeTime(now - 300); // 5 mins ago
    expect(result).toMatch(/\d+m ago/);
  });

  it("returns hours ago for timestamps within the day", () => {
    const now = Math.floor(Date.now() / 1000);
    const result = formatRelativeTime(now - 7200); // 2 hours ago
    expect(result).toMatch(/\d+h ago/);
  });

  it("returns days ago for timestamps within the week", () => {
    const now = Math.floor(Date.now() / 1000);
    const result = formatRelativeTime(now - 172800); // 2 days ago
    expect(result).toMatch(/\d+d ago/);
  });
});

// ─────────────────────────────────────────────────────────
// formatFileSize
// ─────────────────────────────────────────────────────────

describe("formatFileSize", () => {
  it('returns "0 B" for zero bytes', () => {
    expect(formatFileSize(0)).toBe("0 B");
  });

  it("formats bytes correctly", () => {
    expect(formatFileSize(500)).toBe("500 B");
  });

  it("formats kilobytes correctly", () => {
    expect(formatFileSize(1024)).toBe("1 KB");
    expect(formatFileSize(1536)).toBe("1.5 KB");
  });

  it("formats megabytes correctly", () => {
    expect(formatFileSize(1048576)).toBe("1 MB");
  });

  it("formats gigabytes correctly", () => {
    expect(formatFileSize(1073741824)).toBe("1 GB");
  });
});

// ─────────────────────────────────────────────────────────
// formatNumber
// ─────────────────────────────────────────────────────────

describe("formatNumber", () => {
  it("formats small numbers without commas", () => {
    expect(formatNumber(42)).toBe("42");
  });

  it("formats large numbers with commas", () => {
    expect(formatNumber(1000)).toBe("1,000");
    expect(formatNumber(1234567)).toBe("1,234,567");
  });
});

// ─────────────────────────────────────────────────────────
// URL generators
// ─────────────────────────────────────────────────────────

describe("getExplorerUrl", () => {
  it("generates a valid explorer transaction URL", () => {
    const result = getExplorerUrl("abc123");
    expect(result).toContain("/tx/abc123");
    expect(result).toContain("stellar.expert");
  });
});

describe("getAccountExplorerUrl", () => {
  it("generates a valid explorer account URL", () => {
    const result = getAccountExplorerUrl("GABC");
    expect(result).toContain("/account/GABC");
    expect(result).toContain("stellar.expert");
  });
});

describe("getIpfsUrl", () => {
  it("generates a valid IPFS gateway URL", () => {
    const result = getIpfsUrl("QmTest123");
    expect(result).toContain("/QmTest123");
    expect(result).toContain("pinata.cloud");
  });
});

// ─────────────────────────────────────────────────────────
// Validation helpers
// ─────────────────────────────────────────────────────────

describe("isValidStellarAddress", () => {
  it("returns true for a valid 56-char G... address", () => {
    // Valid format: G followed by 55 base32 chars (A-Z, 2-7 only), total 56 chars
    expect(
      isValidStellarAddress(
        "GABCDEFGHIJKLMNOPQRSTUVWXYZ234567ABCDEFGHIJKLMNOPQRSTUVW"
      )
    ).toBe(true);
  });

  it("returns false for an address not starting with G", () => {
    expect(
      isValidStellarAddress(
        "XABCDEFGHIJKLMNOPQRSTUVWXYZ234567ABCDEFGHIJKLMNOPQRSTUVW"
      )
    ).toBe(false);
  });

  it("returns false for an empty string", () => {
    expect(isValidStellarAddress("")).toBe(false);
  });

  it("returns false for wrong length", () => {
    expect(isValidStellarAddress("GABCDEF")).toBe(false);
  });

  it("returns false for lowercase characters", () => {
    expect(
      isValidStellarAddress(
        "Gabcdefghijklmnopqrstuvwxyz234567abcdefghijklmnopqrstuvw"
      )
    ).toBe(false);
  });
});

describe("isValidHash", () => {
  it("returns true for a valid 64-char hex hash", () => {
    expect(
      isValidHash(
        "a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2"
      )
    ).toBe(true);
  });

  it("returns true for uppercase hex hash", () => {
    expect(
      isValidHash(
        "A1B2C3D4E5F6A7B8C9D0E1F2A3B4C5D6E7F8A9B0C1D2E3F4A5B6C7D8E9F0A1B2"
      )
    ).toBe(true);
  });

  it("returns false for wrong length", () => {
    expect(isValidHash("abc123")).toBe(false);
  });

  it("returns false for non-hex characters", () => {
    expect(
      isValidHash(
        "g1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2"
      )
    ).toBe(false);
  });

  it("returns false for empty string", () => {
    expect(isValidHash("")).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────
// getDocTypeColor
// ─────────────────────────────────────────────────────────

describe("getDocTypeColor", () => {
  it("returns correct color for known document types", () => {
    expect(getDocTypeColor("AiImage")).toContain("purple");
    expect(getDocTypeColor("Pdf")).toContain("red");
    expect(getDocTypeColor("Certificate")).toContain("amber");
    expect(getDocTypeColor("Contract")).toContain("blue");
    expect(getDocTypeColor("ResearchPaper")).toContain("cyan");
    expect(getDocTypeColor("Resume")).toContain("emerald");
  });

  it("returns fallback color for unknown document type", () => {
    expect(getDocTypeColor("SomethingElse")).toContain("zinc");
  });
});
