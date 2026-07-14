import { ProductScores, AIRecommendation } from "./pipeline";

export interface ResearchQuery {
  keyword: string;
  category?: string;
  maxPrice?: number;
  maxWeightGrams?: number;
  platforms: string[];
  templateId?: string;
}

export interface ResearchEvidence {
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

export interface ResearchAnalysis {
  listingId: string;
  scores: ProductScores;
  overallScore: number;
}

export interface ResearchRecommendation {
  listingId: string;
  verdict: "BUY" | "WATCH" | "AVOID";
  confidence: number;
  reasoning: string;
  evidenceSummary: string[];
}

export interface IResearchSession {
  _id: string;
  version: number;
  query: ResearchQuery;
  status: "running" | "completed" | "failed";
  createdAt: Date;
  completedAt?: Date;
  listingIds: string[];
  evidence: ResearchEvidence[];
  analysis: ResearchAnalysis[];
  recommendation: ResearchRecommendation[];
  promptVersion: string;
  scoringWeights: { [key: string]: number };
  userDecision?: "accepted" | "rejected" | "pending";
  userDecisionReason?: string;
  savedProductId?: string;
}
