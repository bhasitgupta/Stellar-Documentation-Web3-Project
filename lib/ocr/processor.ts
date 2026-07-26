// ═══════════════════════════════════════════════════════════════
// OCR Processing — Tesseract.js
// ═══════════════════════════════════════════════════════════════

import { hashString } from "@/lib/crypto/hash";

/**
 * Process an image or scanned document to extract text via OCR.
 * Only stores the OCR hash — never the extracted text on-chain.
 *
 * @param file - The image file to process
 * @param onProgress - Optional progress callback (0-100)
 * @returns OCR hash and extracted text (text is for display only, never stored on-chain)
 */
export async function processOCR(
  file: File,
  onProgress?: (progress: number) => void
): Promise<{ ocrHash: string; extractedText: string; confidence: number }> {
  // Only process images and PDFs
  const supportedTypes = [
    "image/png",
    "image/jpeg",
    "image/gif",
    "image/webp",
    "image/bmp",
    "image/tiff",
  ];

  if (!supportedTypes.includes(file.type)) {
    return {
      ocrHash: "none",
      extractedText: "",
      confidence: 0,
    };
  }

  try {
    onProgress?.(10);

    // Dynamically import Tesseract.js (client-side only)
    const Tesseract = await import("tesseract.js");

    onProgress?.(20);

    const imageUrl = URL.createObjectURL(file);

    const result = await Tesseract.recognize(imageUrl, "eng", {
      logger: (info: { progress: number }) => {
        if (info.progress) {
          const progress = Math.round(20 + info.progress * 70);
          onProgress?.(progress);
        }
      },
    });

    URL.revokeObjectURL(imageUrl);

    const extractedText = result.data.text.trim();
    const confidence = result.data.confidence;

    onProgress?.(95);

    // Generate hash of extracted text — NEVER store text on-chain
    const ocrHash = extractedText
      ? await hashString(extractedText)
      : "none";

    onProgress?.(100);

    return {
      ocrHash,
      extractedText,
      confidence,
    };
  } catch (error) {
    console.error("OCR processing failed:", error);
    return {
      ocrHash: "none",
      extractedText: "",
      confidence: 0,
    };
  }
}

/**
 * Check if a file type supports OCR processing.
 */
export function isOCRSupported(fileType: string): boolean {
  return [
    "image/png",
    "image/jpeg",
    "image/gif",
    "image/webp",
    "image/bmp",
    "image/tiff",
  ].includes(fileType);
}

/**
 * Check if a file is likely a scanned document (heuristic).
 * Scanned documents are typically large images or PDFs with image content.
 */
export function isLikelyScannedDocument(file: File): boolean {
  // Images larger than 500KB are likely scanned documents
  if (file.type.startsWith("image/") && file.size > 500 * 1024) {
    return true;
  }
  return false;
}
