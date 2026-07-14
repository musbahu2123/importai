import mongoose, { Schema, Document } from "mongoose";
import {
  IResearchSession,
  ResearchQuery,
  ResearchEvidence,
  ResearchAnalysis,
  ResearchRecommendation,
} from "@/types";
import { Marketplace } from "@/types/marketplace";

interface IResearchSessionDocument extends IResearchSession, Document {}

const ResearchQuerySchema = new Schema(
  {
    keyword: { type: String, required: true },
    category: { type: String },
    maxPrice: { type: Number },
    maxWeightGrams: { type: Number },
    platforms: [
      { type: String, required: true, enum: Object.values(Marketplace) },
    ],
    templateId: { type: String },
  },
  { _id: false },
);

const ScoreDetailSchema = new Schema(
  {
    value: { type: Number, required: true },
    explanation: { type: String, required: true },
  },
  { _id: false },
);

const ResearchEvidenceSchema = new Schema(
  {
    listingId: { type: String, required: true },
    facts: {
      price: Number,
      currency: String,
      weight: Number,
      supplierYears: Number,
      sales: Number,
      reviews: Number,
      adCount: Number,
    },
  },
  { _id: false },
);

const ResearchAnalysisSchema = new Schema(
  {
    listingId: { type: String, required: true },
    scores: {
      demand: { type: ScoreDetailSchema, required: true },
      competition: { type: ScoreDetailSchema, required: true },
      profit: { type: ScoreDetailSchema, required: true },
      shipping: { type: ScoreDetailSchema, required: true },
      supplier: { type: ScoreDetailSchema, required: true },
    },
    overallScore: { type: Number, required: true },
  },
  { _id: false },
);

const ResearchRecommendationSchema = new Schema(
  {
    listingId: { type: String, required: true },
    verdict: {
      type: String,
      enum: ["BUY", "WATCH", "AVOID"],
      required: true,
    },
    confidence: { type: Number, required: true },
    reasoning: { type: String, required: true },
    evidenceSummary: [{ type: String }],
  },
  { _id: false },
);

const ResearchSessionSchema = new Schema<IResearchSessionDocument>({
  version: { type: Number, default: 1 },

  query: { type: ResearchQuerySchema, required: true },

  status: {
    type: String,
    enum: ["running", "completed", "failed"],
    default: "running",
    index: true,
  },

  createdAt: { type: Date, default: Date.now },
  completedAt: { type: Date },

  listingIds: [{ type: String }],

  evidence: [ResearchEvidenceSchema],
  analysis: [ResearchAnalysisSchema],
  recommendation: [ResearchRecommendationSchema],

  promptVersion: { type: String, default: "v1.0" },

  scoringWeights: {
    demand: { type: Number, default: 0.25 },
    competition: { type: Number, default: 0.2 },
    profit: { type: Number, default: 0.3 },
    shipping: { type: Number, default: 0.15 },
    supplier: { type: Number, default: 0.1 },
  },

  userDecision: {
    type: String,
    enum: ["accepted", "rejected", "pending"],
  },
  userDecisionReason: { type: String },
  savedProductId: { type: String },
});

ResearchSessionSchema.index({ "query.keyword": "text" });
ResearchSessionSchema.index({ status: 1, createdAt: -1 });
ResearchSessionSchema.index({ createdAt: -1 });

const ResearchSession =
  mongoose.models.ResearchSession ||
  mongoose.model<IResearchSessionDocument>(
    "ResearchSession",
    ResearchSessionSchema,
  );

export default ResearchSession;
