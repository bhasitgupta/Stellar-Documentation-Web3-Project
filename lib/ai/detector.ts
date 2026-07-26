// ═══════════════════════════════════════════════════════════════
// AI Content Detection — Metadata-Based Heuristic Classifier
// ═══════════════════════════════════════════════════════════════

import { AiStatus } from "@/types";

/**
 * Known AI tool signatures found in file metadata.
 */
const AI_IMAGE_SIGNATURES = [
  "midjourney",
  "dall-e",
  "dalle",
  "stable diffusion",
  "stability.ai",
  "leonardo.ai",
  "adobe firefly",
  "playground ai",
  "nightcafe",
  "dreamstudio",
  "ai-generated",
  "comfyui",
  "automatic1111",
  "invoke ai",
  "neural network",
  "deepai",
  "craiyon",
  "bing image creator",
  "copilot",
];

const AI_TEXT_SIGNATURES = [
  "chatgpt",
  "gpt-4",
  "gpt-3",
  "claude",
  "anthropic",
  "google gemini",
  "bard",
  "copilot",
  "jasper ai",
  "writesonic",
  "copy.ai",
  "notion ai",
  "grammarly ai",
  "quillbot",
  "llama",
  "mistral",
  "perplexity",
];

/**
 * Detect AI-generated content based on file metadata.
 * This is a heuristic approach analyzing EXIF, PDF metadata, and filename patterns.
 * Returns only the classification — never the model output.
 *
 * @param file - The file to analyze
 * @returns AI status classification
 */
export async function detectAIContent(
  file: File
): Promise<{
  status: AiStatus;
  confidence: number;
  indicators: string[];
}> {
  const indicators: string[] = [];
  let aiScore = 0;

  // 1. Check filename for AI tool signatures
  const filenameLower = file.name.toLowerCase();
  for (const sig of [...AI_IMAGE_SIGNATURES, ...AI_TEXT_SIGNATURES]) {
    if (filenameLower.includes(sig.replace(/\s/g, "")) || filenameLower.includes(sig.replace(/\s/g, "-"))) {
      indicators.push(`Filename contains AI tool signature: "${sig}"`);
      aiScore += 30;
    }
  }

  // Common AI image naming patterns
  if (/^(image|img|photo|pic)[\s_-]?\d{4,}/i.test(file.name)) {
    indicators.push("Filename matches common AI-generated image pattern");
    aiScore += 5;
  }

  // 2. Check file metadata (for images)
  if (file.type.startsWith("image/")) {
    const metadataResult = await analyzeImageMetadata(file);
    aiScore += metadataResult.score;
    indicators.push(...metadataResult.indicators);
  }

  // 3. Check PDF metadata
  if (file.type === "application/pdf") {
    const pdfResult = await analyzePdfMetadata(file);
    aiScore += pdfResult.score;
    indicators.push(...pdfResult.indicators);
  }

  // 4. Determine classification
  let status: AiStatus;
  let confidence: number;

  if (aiScore >= 50) {
    status = AiStatus.AiGenerated;
    confidence = Math.min(95, 50 + aiScore);
  } else if (aiScore >= 20) {
    status = AiStatus.MixedContent;
    confidence = 40 + aiScore;
  } else if (aiScore > 0) {
    status = AiStatus.Unknown;
    confidence = 30;
  } else {
    // No AI indicators found — likely human-created
    status = AiStatus.HumanCreated;
    confidence = 60; // Can't be 100% sure without deep analysis
    indicators.push("No AI-generation indicators detected");
  }

  return { status, confidence, indicators };
}

/**
 * Analyze image EXIF metadata for AI tool signatures.
 */
async function analyzeImageMetadata(
  file: File
): Promise<{ score: number; indicators: string[] }> {
  const indicators: string[] = [];
  let score = 0;

  try {
    // Read first 64KB for EXIF data
    const slice = file.slice(0, 65536);
    const buffer = await slice.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const text = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
    const textLower = text.toLowerCase();

    // Check for AI tool signatures in EXIF
    for (const sig of AI_IMAGE_SIGNATURES) {
      if (textLower.includes(sig)) {
        indicators.push(`Image metadata contains AI signature: "${sig}"`);
        score += 40;
        break;
      }
    }

    // Check for missing camera EXIF data (AI images don't have this)
    const hasExifCamera =
      textLower.includes("canon") ||
      textLower.includes("nikon") ||
      textLower.includes("sony") ||
      textLower.includes("apple") ||
      textLower.includes("samsung") ||
      textLower.includes("google pixel") ||
      textLower.includes("fujifilm") ||
      textLower.includes("olympus");

    if (!hasExifCamera && file.size > 100 * 1024) {
      indicators.push("No camera manufacturer data found in metadata");
      score += 10;
    }

    // Check for common AI image software tags
    if (textLower.includes("dream") || textLower.includes("diffusion")) {
      indicators.push("Image metadata contains diffusion model reference");
      score += 35;
    }
  } catch {
    // Metadata reading failed — inconclusive
  }

  return { score, indicators };
}

/**
 * Analyze PDF metadata for AI tool signatures.
 */
async function analyzePdfMetadata(
  file: File
): Promise<{ score: number; indicators: string[] }> {
  const indicators: string[] = [];
  let score = 0;

  try {
    // Read first 4KB of PDF header
    const slice = file.slice(0, 4096);
    const buffer = await slice.arrayBuffer();
    const text = new TextDecoder("utf-8", { fatal: false }).decode(
      new Uint8Array(buffer)
    );
    const textLower = text.toLowerCase();

    // Check PDF producer/creator fields for AI tools
    for (const sig of AI_TEXT_SIGNATURES) {
      if (textLower.includes(sig)) {
        indicators.push(`PDF metadata contains AI tool reference: "${sig}"`);
        score += 35;
        break;
      }
    }

    // Check for LaTeX (common in AI-assisted research papers)
    if (textLower.includes("latex") || textLower.includes("pdflatex")) {
      indicators.push("PDF generated with LaTeX (common in academic papers)");
      score += 5;
    }
  } catch {
    // PDF metadata reading failed
  }

  return { score, indicators };
}

/**
 * Get a human-readable label for an AI status.
 */
export function getAiStatusLabel(status: AiStatus): string {
  switch (status) {
    case AiStatus.AiGenerated:
      return "AI Generated";
    case AiStatus.HumanCreated:
      return "Human Created";
    case AiStatus.MixedContent:
      return "Mixed Content";
    case AiStatus.Unknown:
    default:
      return "Unknown";
  }
}

/**
 * Get the color class for an AI status.
 */
export function getAiStatusColor(status: AiStatus): string {
  switch (status) {
    case AiStatus.AiGenerated:
      return "text-purple-400 bg-purple-500/10 border-purple-500/30";
    case AiStatus.HumanCreated:
      return "text-emerald-400 bg-emerald-500/10 border-emerald-500/30";
    case AiStatus.MixedContent:
      return "text-amber-400 bg-amber-500/10 border-amber-500/30";
    case AiStatus.Unknown:
    default:
      return "text-zinc-400 bg-zinc-500/10 border-zinc-500/30";
  }
}
