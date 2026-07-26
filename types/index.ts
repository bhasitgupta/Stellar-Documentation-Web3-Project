// ═══════════════════════════════════════════════════════════════
// AI Trust Passport — TypeScript Types & Validation Schemas
// ═══════════════════════════════════════════════════════════════

import { z } from "zod";

// ─────────────────────────────────────────────────────────
// ENUMS — Mirror the Soroban contract types
// ─────────────────────────────────────────────────────────

export enum DocumentType {
  AiImage = "AiImage",
  Pdf = "Pdf",
  Certificate = "Certificate",
  Contract = "Contract",
  ResearchPaper = "ResearchPaper",
  Assignment = "Assignment",
  Resume = "Resume",
  Transcript = "Transcript",
  Legal = "Legal",
  Government = "Government",
  License = "License",
  Other = "Other",
}

export enum AiStatus {
  AiGenerated = "AiGenerated",
  HumanCreated = "HumanCreated",
  MixedContent = "MixedContent",
  Unknown = "Unknown",
}

export enum PassportStatus {
  Active = "Active",
  Revoked = "Revoked",
  Expired = "Expired",
  Replaced = "Replaced",
}

export enum VerificationResult {
  Authentic = "Authentic",
  Modified = "Modified",
  NotFound = "NotFound",
  Revoked = "Revoked",
  Duplicate = "Duplicate",
}

export enum TransactionStatus {
  Pending = "Pending",
  Confirmed = "Confirmed",
  Failed = "Failed",
}

export enum EventType {
  PassportCreated = "PassportCreated",
  VerificationRequested = "VerificationRequested",
  VerificationPassed = "VerificationPassed",
  VerificationFailed = "VerificationFailed",
  DocumentUpdated = "DocumentUpdated",
  DocumentRevoked = "DocumentRevoked",
  NewVersionCreated = "NewVersionCreated",
  OwnershipVerified = "OwnershipVerified",
}

// ─────────────────────────────────────────────────────────
// CORE DATA TYPES
// ─────────────────────────────────────────────────────────

export interface Passport {
  id: number;
  fileHash: string;
  ipfsCid: string;
  owner: string;
  timestamp: number;
  docType: DocumentType;
  aiStatus: AiStatus;
  status: PassportStatus;
  ocrHash: string;
  version: number;
  prevVersionId: number;
  verificationCount: number;
  lastVerified: number;
}

export interface VerificationRecord {
  passportId: number;
  verifier: string;
  timestamp: number;
  result: VerificationResult;
  submittedHash: string;
}

export interface ActivityEvent {
  id: string;
  type: EventType;
  walletAddress: string;
  timestamp: number;
  transactionHash: string;
  passportId?: number;
  details?: string;
}

export interface TransactionRecord {
  hash: string;
  status: TransactionStatus;
  timestamp: number;
  type: string;
  explorerUrl: string;
  passportId?: number;
  error?: string;
  isLocal?: boolean;
}

// ─────────────────────────────────────────────────────────
// WALLET TYPES
// ─────────────────────────────────────────────────────────

export interface WalletInfo {
  address: string;
  publicKey: string;
  network: string;
  isConnected: boolean;
}

export interface WalletBalance {
  asset: string;
  balance: string;
}

export type WalletType = "freighter" | "xbull" | "albedo" | "lobstr";

export interface WalletError {
  code: string;
  message: string;
  walletType?: WalletType;
}

// ─────────────────────────────────────────────────────────
// UPLOAD TYPES
// ─────────────────────────────────────────────────────────

export interface FileUploadState {
  file: File | null;
  hash: string;
  ipfsCid: string;
  ocrHash: string;
  ocrText: string;
  aiStatus: AiStatus;
  docType: DocumentType;
  isHashing: boolean;
  isUploading: boolean;
  isRegistering: boolean;
  hashProgress: number;
  uploadProgress: number;
  step: UploadStep;
  error: string | null;
}

export enum UploadStep {
  SelectFile = 0,
  GenerateHash = 1,
  DetectAI = 2,
  UploadIPFS = 3,
  RegisterOnChain = 4,
  Complete = 5,
}

// ─────────────────────────────────────────────────────────
// SEARCH TYPES
// ─────────────────────────────────────────────────────────

export type SearchField =
  | "passportId"
  | "hash"
  | "wallet"
  | "docType"
  | "status";

export interface SearchQuery {
  field: SearchField;
  value: string;
}

export interface SearchResult {
  passport: Passport;
  matchType: SearchField;
}

// ─────────────────────────────────────────────────────────
// DASHBOARD TYPES
// ─────────────────────────────────────────────────────────

export interface DashboardStats {
  totalDocuments: number;
  totalVerifications: number;
  activePassports: number;
  revokedPassports: number;
  recentActivity: ActivityEvent[];
}

export interface ChartDataPoint {
  name: string;
  value: number;
  fill?: string;
}

// ─────────────────────────────────────────────────────────
// ZOD VALIDATION SCHEMAS
// ─────────────────────────────────────────────────────────

export const documentTypeSchema = z.nativeEnum(DocumentType);

export const aiStatusSchema = z.nativeEnum(AiStatus);

export const uploadFormSchema = z.object({
  file: z.instanceof(File, { message: "Please select a file" }),
  docType: documentTypeSchema,
  aiStatus: aiStatusSchema,
  description: z.string().max(500).optional(),
});

export type UploadFormValues = z.infer<typeof uploadFormSchema>;

export const verifyFormSchema = z.object({
  file: z.instanceof(File, { message: "Please select a file to verify" }),
});

export type VerifyFormValues = z.infer<typeof verifyFormSchema>;

export const searchFormSchema = z.object({
  field: z.enum(["passportId", "hash", "wallet", "docType", "status"]),
  value: z.string().min(1, "Search value is required"),
});

export type SearchFormValues = z.infer<typeof searchFormSchema>;

// ─────────────────────────────────────────────────────────
// UTILITY TYPES
// ─────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

// File size limits (in bytes)
export const FILE_SIZE_LIMITS = {
  MAX_FILE_SIZE: 100 * 1024 * 1024, // 100MB
  MAX_IMAGE_SIZE: 50 * 1024 * 1024, // 50MB
  MIN_FILE_SIZE: 1, // 1 byte minimum
} as const;

// Supported file types with MIME types
export const SUPPORTED_FILE_TYPES: Record<string, string[]> = {
  image: ["image/png", "image/jpeg", "image/gif", "image/webp", "image/svg+xml"],
  document: [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  spreadsheet: [
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ],
  text: ["text/plain", "text/csv", "text/markdown"],
} as const;

export const ALL_SUPPORTED_MIMES = Object.values(SUPPORTED_FILE_TYPES).flat();

// Document type display labels
export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  [DocumentType.AiImage]: "AI-Generated Image",
  [DocumentType.Pdf]: "PDF Document",
  [DocumentType.Certificate]: "Certificate",
  [DocumentType.Contract]: "Contract",
  [DocumentType.ResearchPaper]: "Research Paper",
  [DocumentType.Assignment]: "College Assignment",
  [DocumentType.Resume]: "Resume / CV",
  [DocumentType.Transcript]: "Academic Transcript",
  [DocumentType.Legal]: "Legal Document",
  [DocumentType.Government]: "Government Document",
  [DocumentType.License]: "Digital License",
  [DocumentType.Other]: "Other",
};

// AI status display labels
export const AI_STATUS_LABELS: Record<AiStatus, string> = {
  [AiStatus.AiGenerated]: "AI Generated",
  [AiStatus.HumanCreated]: "Human Created",
  [AiStatus.MixedContent]: "Mixed Content",
  [AiStatus.Unknown]: "Unknown",
};

// Passport status display config
export const PASSPORT_STATUS_CONFIG: Record<
  PassportStatus,
  { label: string; color: string; icon: string }
> = {
  [PassportStatus.Active]: {
    label: "Active",
    color: "text-emerald-400",
    icon: "check-circle",
  },
  [PassportStatus.Revoked]: {
    label: "Revoked",
    color: "text-red-400",
    icon: "x-circle",
  },
  [PassportStatus.Expired]: {
    label: "Expired",
    color: "text-amber-400",
    icon: "clock",
  },
  [PassportStatus.Replaced]: {
    label: "Replaced",
    color: "text-blue-400",
    icon: "refresh-cw",
  },
};

// Verification result display config
export const VERIFICATION_RESULT_CONFIG: Record<
  VerificationResult,
  { label: string; color: string; bgColor: string; icon: string }
> = {
  [VerificationResult.Authentic]: {
    label: "Authentic",
    color: "text-emerald-400",
    bgColor: "bg-emerald-500/10",
    icon: "shield-check",
  },
  [VerificationResult.Modified]: {
    label: "Modified / Tampered",
    color: "text-red-400",
    bgColor: "bg-red-500/10",
    icon: "alert-triangle",
  },
  [VerificationResult.NotFound]: {
    label: "Not Registered",
    color: "text-zinc-400",
    bgColor: "bg-zinc-500/10",
    icon: "help-circle",
  },
  [VerificationResult.Revoked]: {
    label: "Revoked",
    color: "text-amber-400",
    bgColor: "bg-amber-500/10",
    icon: "ban",
  },
  [VerificationResult.Duplicate]: {
    label: "Duplicate",
    color: "text-blue-400",
    bgColor: "bg-blue-500/10",
    icon: "copy",
  },
};
