import { describe, it, expect } from "vitest";
import { getAiStatusLabel, getAiStatusColor } from "@/lib/ai/detector";
import { AiStatus } from "@/types";

// ─────────────────────────────────────────────────────────
// getAiStatusLabel
// ─────────────────────────────────────────────────────────

describe("getAiStatusLabel", () => {
  it('returns "AI Generated" for AiGenerated status', () => {
    expect(getAiStatusLabel(AiStatus.AiGenerated)).toBe("AI Generated");
  });

  it('returns "Human Created" for HumanCreated status', () => {
    expect(getAiStatusLabel(AiStatus.HumanCreated)).toBe("Human Created");
  });

  it('returns "Mixed Content" for MixedContent status', () => {
    expect(getAiStatusLabel(AiStatus.MixedContent)).toBe("Mixed Content");
  });

  it('returns "Unknown" for Unknown status', () => {
    expect(getAiStatusLabel(AiStatus.Unknown)).toBe("Unknown");
  });
});

// ─────────────────────────────────────────────────────────
// getAiStatusColor
// ─────────────────────────────────────────────────────────

describe("getAiStatusColor", () => {
  it("returns purple classes for AiGenerated", () => {
    const result = getAiStatusColor(AiStatus.AiGenerated);
    expect(result).toContain("purple");
  });

  it("returns emerald classes for HumanCreated", () => {
    const result = getAiStatusColor(AiStatus.HumanCreated);
    expect(result).toContain("emerald");
  });

  it("returns amber classes for MixedContent", () => {
    const result = getAiStatusColor(AiStatus.MixedContent);
    expect(result).toContain("amber");
  });

  it("returns zinc classes for Unknown", () => {
    const result = getAiStatusColor(AiStatus.Unknown);
    expect(result).toContain("zinc");
  });
});
