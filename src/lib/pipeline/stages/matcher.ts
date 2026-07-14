import {
  PipelineResult,
  addStageTiming,
  addError,
  setMatchedProduct,
  markNewProduct,
} from "../PipelineResult";
import Product from "@/models/Product";
import { connect } from "http2";

// Fuzzy match thresholds
const WORD_OVERLAP_THRESHOLD = 0.6; // 60% of words must match
const PRICE_RANGE_MATCH = true; // Must be same price range
const CATEGORY_MATCH = true; // Must be same category
const WEIGHT_TOLERANCE_PERCENT = 0.2; // ±20% weight tolerance

function calculateWordOverlap(words1: string[], words2: string[]): number {
  const set1 = new Set(words1);
  const set2 = new Set(words2);

  const intersection = [...set1].filter((w) => set2.has(w));
  const union = new Set([...set1, ...set2]);

  return intersection.length / union.size;
}

function weightsMatch(w1: number | undefined, w2: number | undefined): boolean {
  if (!w1 || !w2) return true; // If either missing, don't reject on weight

  const diff = Math.abs(w1 - w2) / Math.max(w1, w2);
  return diff <= WEIGHT_TOLERANCE_PERCENT;
}

async function findMatchByFingerprint(
  result: PipelineResult,
): Promise<string | null> {
  const fp = result.fingerprint;
  if (!fp) return null;

  // Query: same category, same price range
  const candidates = await Product.find({
    "fingerprint.category": fp.category,
    "fingerprint.priceRange": fp.priceRange,
  }).limit(50);

  let bestMatch: { productId: string; score: number } | null = null;

  for (const candidate of candidates) {
    // Check word overlap
    const overlap = calculateWordOverlap(
      fp.titleWords,
      candidate.fingerprint.titleWords,
    );

    // Check weight match
    const weightOk = weightsMatch(
      fp.weightGrams,
      candidate.fingerprint.weightGrams,
    );

    // Must pass all hard filters
    if (overlap < WORD_OVERLAP_THRESHOLD) continue;
    if (CATEGORY_MATCH && candidate.fingerprint.category !== fp.category)
      continue;
    if (PRICE_RANGE_MATCH && candidate.fingerprint.priceRange !== fp.priceRange)
      continue;
    if (!weightOk) continue;

    // Score = word overlap (primary) + weight similarity bonus
    let score = overlap;
    if (fp.weightGrams && candidate.fingerprint.weightGrams) {
      const weightSim =
        1 -
        Math.abs(fp.weightGrams - candidate.fingerprint.weightGrams) /
          Math.max(fp.weightGrams, candidate.fingerprint.weightGrams);
      score += weightSim * 0.3;
    }

    if (!bestMatch || score > bestMatch.score) {
      bestMatch = { productId: candidate._id.toString(), score };
    }
  }

  return bestMatch?.productId || null;
}

// Fallback: if fuzzy match uncertain, use OpenAI embedding (V1.5 - skip for now, log it)
async function findMatchByEmbedding(
  result: PipelineResult,
): Promise<string | null> {
  // TODO: Implement when we have Embedding collection + OpenAI embeddings
  // For V1, fuzzy match is sufficient. Log when we would have used embedding.
  console.log(
    "[Matcher] Embedding fallback skipped - fuzzy match sufficient or no match found",
  );
  return null;
}

export async function matcherStage(
  result: PipelineResult,
): Promise<PipelineResult> {
  const startTime = Date.now();

  try {
    if (!result.fingerprint) {
      throw new Error("Fingerprint must run before matcher stage");
    }

    // Step 1: Fuzzy match
    const matchedId = await findMatchByFingerprint(result);

    if (matchedId) {
      setMatchedProduct(result, matchedId);
      console.log(`[Matcher] Matched to existing product: ${matchedId}`);
    } else {
      // Step 2: If uncertain, try embedding (logged but skipped in V1)
      const embeddingMatch = await findMatchByEmbedding(result);

      if (embeddingMatch) {
        setMatchedProduct(result, embeddingMatch);
      } else {
        markNewProduct(result);
        console.log("[Matcher] No match found - new product");
      }
    }

    addStageTiming(result, "matcher", startTime);
  } catch (error) {
    addError(
      result,
      "matcher",
      error instanceof Error ? error.message : "Unknown error",
    );
    // Fail safe: mark as new product
    markNewProduct(result);
  }

  return result;
}
