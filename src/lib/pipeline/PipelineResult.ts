import {
  RawListing,
  NormalizedListing,
  ProductFingerprint,
  ProductEvidence,
  ProductScores,
  AIRecommendation,
} from "@/types";

export interface PipelineResult {
  rawListing: RawListing;
  normalizedListing?: NormalizedListing;
  fingerprint?: ProductFingerprint;
  matchedProductId?: string;
  isNewProduct: boolean;
  evidence?: ProductEvidence;
  scores?: ProductScores;
  overallScore?: number;
  recommendation?: AIRecommendation;
  stageTimings: { [stage: string]: number };
  errors: { stage: string; message: string }[];
  createdAt: Date;
}

export function createInitialResult(rawListing: RawListing): PipelineResult {
  return {
    rawListing,
    isNewProduct: false,
    stageTimings: {},
    errors: [],
    createdAt: new Date(),
  };
}

export function addStageTiming(
  result: PipelineResult,
  stage: string,
  startTime: number,
): void {
  result.stageTimings[stage] = Date.now() - startTime;
}

export function addError(
  result: PipelineResult,
  stage: string,
  message: string,
): void {
  result.errors.push({ stage, message });
}

export function markNewProduct(result: PipelineResult): void {
  result.isNewProduct = true;
}

export function setMatchedProduct(
  result: PipelineResult,
  productId: string,
): void {
  result.matchedProductId = productId;
  result.isNewProduct = false;
}
