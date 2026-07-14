import { RawListing, NormalizedListing, ProductFingerprint } from "./listing";

export interface ProductEvidence {
  listingId: string;
  facts: {
    price?: number;
    currency?: string;
    weight?: number;
    supplierYears?: number;
    sales?: number;
    reviews?: number;
    adCount?: number;
  };
}

export interface ScoreDetail {
  value: number;
  explanation: string;
}

export interface ProductScores {
  demand: ScoreDetail;
  competition: ScoreDetail;
  profit: ScoreDetail;
  shipping: ScoreDetail;
  supplier: ScoreDetail;
}

export interface AIRecommendation {
  verdict: "BUY" | "WATCH" | "AVOID";
  confidence: number;
  reasoning: string;
  evidenceSummary: string[];
}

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
