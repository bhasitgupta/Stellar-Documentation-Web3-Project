import { describe, it, expect } from "vitest";
import { isValidSha256, compareHashes } from "@/lib/crypto/hash";

// ─────────────────────────────────────────────────────────
// isValidSha256
// ─────────────────────────────────────────────────────────

describe("isValidSha256", () => {
  it("returns true for a valid lowercase 64-char hex hash", () => {
    expect(
      isValidSha256(
        "a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2"
      )
    ).toBe(true);
  });

  it("returns true for a valid uppercase 64-char hex hash", () => {
    expect(
      isValidSha256(
        "A1B2C3D4E5F6A7B8C9D0E1F2A3B4C5D6E7F8A9B0C1D2E3F4A5B6C7D8E9F0A1B2"
      )
    ).toBe(true);
  });

  it("returns true for mixed-case hex hash", () => {
    expect(
      isValidSha256(
        "a1B2c3D4e5F6a7B8c9D0e1F2a3B4c5D6e7F8a9B0c1D2e3F4a5B6c7D8e9F0a1B2"
      )
    ).toBe(true);
  });

  it("returns false for empty string", () => {
    expect(isValidSha256("")).toBe(false);
  });

  it("returns false for hash that is too short", () => {
    expect(isValidSha256("a1b2c3d4")).toBe(false);
  });

  it("returns false for hash that is too long", () => {
    expect(
      isValidSha256(
        "a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2ff"
      )
    ).toBe(false);
  });

  it("returns false for non-hex characters", () => {
    expect(
      isValidSha256(
        "g1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2"
      )
    ).toBe(false);
  });

  it("returns false for hash with spaces", () => {
    expect(
      isValidSha256(
        "a1b2c3d4 e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b"
      )
    ).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────
// compareHashes
// ─────────────────────────────────────────────────────────

describe("compareHashes", () => {
  const hash1 =
    "a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2";
  const hash2 =
    "ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff";

  it("returns true for identical hashes", () => {
    expect(compareHashes(hash1, hash1)).toBe(true);
  });

  it("returns true for same hash in different cases", () => {
    expect(compareHashes(hash1, hash1.toUpperCase())).toBe(true);
  });

  it("returns false for different hashes", () => {
    expect(compareHashes(hash1, hash2)).toBe(false);
  });

  it("returns false for different length strings", () => {
    expect(compareHashes(hash1, "abc")).toBe(false);
  });

  it("returns true for two empty strings", () => {
    expect(compareHashes("", "")).toBe(true);
  });
});
