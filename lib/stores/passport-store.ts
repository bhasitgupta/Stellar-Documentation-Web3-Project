// ═══════════════════════════════════════════════════════════════
// Passport Store — Zustand with localStorage persistence
// ═══════════════════════════════════════════════════════════════

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  AiStatus,
  DocumentType,
  UploadStep,
  type FileUploadState,
  type Passport,
} from "@/types";

interface PassportState {
  // Upload flow
  upload: FileUploadState;

  // Passports cache
  passports: Map<number, Passport>;
  userPassportIds: number[];
  isLoadingPassports: boolean;

  // Upload actions
  setFile: (file: File | null) => void;
  setHash: (hash: string) => void;
  setIpfsCid: (cid: string) => void;
  setOcrHash: (hash: string) => void;
  setOcrText: (text: string) => void;
  setAiStatus: (status: AiStatus) => void;
  setDocType: (type: DocumentType) => void;
  setStep: (step: UploadStep) => void;
  setHashing: (isHashing: boolean) => void;
  setUploading: (isUploading: boolean) => void;
  setRegistering: (isRegistering: boolean) => void;
  setHashProgress: (progress: number) => void;
  setUploadProgress: (progress: number) => void;
  setUploadError: (error: string | null) => void;
  resetUpload: () => void;

  // Passport cache actions
  setPassport: (passport: Passport) => void;
  setPassports: (passports: Passport[]) => void;
  setUserPassportIds: (ids: number[]) => void;
  setLoadingPassports: (loading: boolean) => void;
  clearCache: () => void;
}

const initialUpload: FileUploadState = {
  file: null,
  hash: "",
  ipfsCid: "",
  ocrHash: "",
  ocrText: "",
  aiStatus: AiStatus.Unknown,
  docType: DocumentType.Pdf,
  isHashing: false,
  isUploading: false,
  isRegistering: false,
  hashProgress: 0,
  uploadProgress: 0,
  step: UploadStep.SelectFile,
  error: null,
};

export const usePassportStore = create<PassportState>()(
  persist(
    (set) => ({
      upload: { ...initialUpload },
      passports: new Map(),
      userPassportIds: [],
      isLoadingPassports: false,

      // Upload actions
      setFile: (file) =>
        set((state) => ({ upload: { ...state.upload, file, error: null } })),
      setHash: (hash) =>
        set((state) => ({ upload: { ...state.upload, hash } })),
      setIpfsCid: (ipfsCid) =>
        set((state) => ({ upload: { ...state.upload, ipfsCid } })),
      setOcrHash: (ocrHash) =>
        set((state) => ({ upload: { ...state.upload, ocrHash } })),
      setOcrText: (ocrText) =>
        set((state) => ({ upload: { ...state.upload, ocrText } })),
      setAiStatus: (aiStatus) =>
        set((state) => ({ upload: { ...state.upload, aiStatus } })),
      setDocType: (docType) =>
        set((state) => ({ upload: { ...state.upload, docType } })),
      setStep: (step) =>
        set((state) => ({ upload: { ...state.upload, step } })),
      setHashing: (isHashing) =>
        set((state) => ({ upload: { ...state.upload, isHashing } })),
      setUploading: (isUploading) =>
        set((state) => ({ upload: { ...state.upload, isUploading } })),
      setRegistering: (isRegistering) =>
        set((state) => ({ upload: { ...state.upload, isRegistering } })),
      setHashProgress: (hashProgress) =>
        set((state) => ({ upload: { ...state.upload, hashProgress } })),
      setUploadProgress: (uploadProgress) =>
        set((state) => ({ upload: { ...state.upload, uploadProgress } })),
      setUploadError: (error) =>
        set((state) => ({
          upload: { ...state.upload, error, isHashing: false, isUploading: false, isRegistering: false },
        })),
      resetUpload: () => set({ upload: { ...initialUpload } }),

      // Passport cache actions
      setPassport: (passport) =>
        set((state) => {
          const newMap = new Map(state.passports);
          newMap.set(passport.id, passport);
          return { passports: newMap };
        }),
      setPassports: (passports) =>
        set(() => {
          const newMap = new Map<number, Passport>();
          passports.forEach((p) => newMap.set(p.id, p));
          return { passports: newMap };
        }),
      setUserPassportIds: (ids) => set({ userPassportIds: ids }),
      setLoadingPassports: (loading) => set({ isLoadingPassports: loading }),
      clearCache: () =>
        set({ passports: new Map(), userPassportIds: [] }),
    }),
    {
      name: "atp_passports",
      partialize: (state) => ({
        passports: state.passports,
        userPassportIds: state.userPassportIds,
      }),
      storage: {
        getItem: (name) => {
          const str = localStorage.getItem(name);
          if (!str) return null;
          const parsed = JSON.parse(str);
          // Convert passports array-of-entries back to Map
          if (parsed?.state?.passports && Array.isArray(parsed.state.passports)) {
            parsed.state.passports = new Map<number, Passport>(parsed.state.passports);
          }
          return parsed;
        },
        setItem: (name, value) => {
          // Convert Map to array-of-entries for JSON serialization
          const toSave = {
            ...value,
            state: {
              ...value.state,
              passports: value.state.passports instanceof Map
                ? Array.from(value.state.passports.entries())
                : value.state.passports,
            },
          };
          localStorage.setItem(name, JSON.stringify(toSave));
        },
        removeItem: (name) => localStorage.removeItem(name),
      },
    }
  )
);
