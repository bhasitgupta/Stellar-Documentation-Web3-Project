import { describe, it, expect } from "vitest";
import {
  DocumentType,
  AiStatus,
  PassportStatus,
  VerificationResult,
  TransactionStatus,
  EventType,
  UploadStep,
  FILE_SIZE_LIMITS,
  DOCUMENT_TYPE_LABELS,
  AI_STATUS_LABELS,
  PASSPORT_STATUS_CONFIG,
  VERIFICATION_RESULT_CONFIG,
  searchFormSchema,
} from "@/types";

// ─────────────────────────────────────────────────────────
// ENUM VALUES
// ─────────────────────────────────────────────────────────

describe("DocumentType enum", () => {
  it("contains all expected document types", () => {
    expect(DocumentType.AiImage).toBe("AiImage");
    expect(DocumentType.Pdf).toBe("Pdf");
    expect(DocumentType.Certificate).toBe("Certificate");
    expect(DocumentType.Contract).toBe("Contract");
    expect(DocumentType.ResearchPaper).toBe("ResearchPaper");
    expect(DocumentType.Assignment).toBe("Assignment");
    expect(DocumentType.Resume).toBe("Resume");
    expect(DocumentType.Transcript).toBe("Transcript");
    expect(DocumentType.Legal).toBe("Legal");
    expect(DocumentType.Government).toBe("Government");
    expect(DocumentType.License).toBe("License");
    expect(DocumentType.Other).toBe("Other");
  });

  it("has exactly 12 values", () => {
    const values = Object.values(DocumentType);
    expect(values).toHaveLength(12);
  });
});

describe("AiStatus enum", () => {
  it("contains all expected AI statuses", () => {
    expect(AiStatus.AiGenerated).toBe("AiGenerated");
    expect(AiStatus.HumanCreated).toBe("HumanCreated");
    expect(AiStatus.MixedContent).toBe("MixedContent");
    expect(AiStatus.Unknown).toBe("Unknown");
  });

  it("has exactly 4 values", () => {
    expect(Object.values(AiStatus)).toHaveLength(4);
  });
});

describe("PassportStatus enum", () => {
  it("contains all expected passport statuses", () => {
    expect(PassportStatus.Active).toBe("Active");
    expect(PassportStatus.Revoked).toBe("Revoked");
    expect(PassportStatus.Expired).toBe("Expired");
    expect(PassportStatus.Replaced).toBe("Replaced");
  });

  it("has exactly 4 values", () => {
    expect(Object.values(PassportStatus)).toHaveLength(4);
  });
});

describe("VerificationResult enum", () => {
  it("contains all expected results", () => {
    expect(VerificationResult.Authentic).toBe("Authentic");
    expect(VerificationResult.Modified).toBe("Modified");
    expect(VerificationResult.NotFound).toBe("NotFound");
    expect(VerificationResult.Revoked).toBe("Revoked");
    expect(VerificationResult.Duplicate).toBe("Duplicate");
  });

  it("has exactly 5 values", () => {
    expect(Object.values(VerificationResult)).toHaveLength(5);
  });
});

describe("TransactionStatus enum", () => {
  it("has exactly 3 values", () => {
    expect(Object.values(TransactionStatus)).toHaveLength(3);
  });
});

describe("EventType enum", () => {
  it("has exactly 8 values", () => {
    expect(Object.values(EventType)).toHaveLength(8);
  });
});

describe("UploadStep enum", () => {
  it("has sequential numeric values", () => {
    expect(UploadStep.SelectFile).toBe(0);
    expect(UploadStep.GenerateHash).toBe(1);
    expect(UploadStep.DetectAI).toBe(2);
    expect(UploadStep.UploadIPFS).toBe(3);
    expect(UploadStep.RegisterOnChain).toBe(4);
    expect(UploadStep.Complete).toBe(5);
  });
});

// ─────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────

describe("FILE_SIZE_LIMITS", () => {
  it("has correct max file size (100MB)", () => {
    expect(FILE_SIZE_LIMITS.MAX_FILE_SIZE).toBe(100 * 1024 * 1024);
  });

  it("has correct max image size (50MB)", () => {
    expect(FILE_SIZE_LIMITS.MAX_IMAGE_SIZE).toBe(50 * 1024 * 1024);
  });

  it("has minimum file size of 1 byte", () => {
    expect(FILE_SIZE_LIMITS.MIN_FILE_SIZE).toBe(1);
  });
});

describe("DOCUMENT_TYPE_LABELS", () => {
  it("has a label for every DocumentType", () => {
    for (const docType of Object.values(DocumentType)) {
      expect(DOCUMENT_TYPE_LABELS[docType as DocumentType]).toBeDefined();
      expect(typeof DOCUMENT_TYPE_LABELS[docType as DocumentType]).toBe(
        "string"
      );
    }
  });
});

describe("AI_STATUS_LABELS", () => {
  it("has a label for every AiStatus", () => {
    for (const status of Object.values(AiStatus)) {
      expect(AI_STATUS_LABELS[status as AiStatus]).toBeDefined();
      expect(typeof AI_STATUS_LABELS[status as AiStatus]).toBe("string");
    }
  });
});

describe("PASSPORT_STATUS_CONFIG", () => {
  it("has config for every PassportStatus", () => {
    for (const status of Object.values(PassportStatus)) {
      const config = PASSPORT_STATUS_CONFIG[status as PassportStatus];
      expect(config).toBeDefined();
      expect(config.label).toBeDefined();
      expect(config.color).toBeDefined();
      expect(config.icon).toBeDefined();
    }
  });
});

describe("VERIFICATION_RESULT_CONFIG", () => {
  it("has config for every VerificationResult", () => {
    for (const result of Object.values(VerificationResult)) {
      const config = VERIFICATION_RESULT_CONFIG[result as VerificationResult];
      expect(config).toBeDefined();
      expect(config.label).toBeDefined();
      expect(config.color).toBeDefined();
      expect(config.bgColor).toBeDefined();
      expect(config.icon).toBeDefined();
    }
  });
});

// ─────────────────────────────────────────────────────────
// ZOD SCHEMAS
// ─────────────────────────────────────────────────────────

describe("searchFormSchema", () => {
  it("validates correct search input", () => {
    const result = searchFormSchema.safeParse({
      field: "hash",
      value: "abc123",
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty value", () => {
    const result = searchFormSchema.safeParse({
      field: "hash",
      value: "",
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid field", () => {
    const result = searchFormSchema.safeParse({
      field: "invalidField",
      value: "abc",
    });
    expect(result.success).toBe(false);
  });

  it("accepts all valid field types", () => {
    const validFields = ["passportId", "hash", "wallet", "docType", "status"];
    for (const field of validFields) {
      const result = searchFormSchema.safeParse({
        field,
        value: "test",
      });
      expect(result.success).toBe(true);
    }
  });
});
