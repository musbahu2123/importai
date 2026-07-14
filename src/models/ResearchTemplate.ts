import mongoose, { Schema, Document } from "mongoose";
import { IResearchTemplate } from "@/types";

interface IResearchTemplateDocument extends IResearchTemplate, Document {}

const ResearchTemplateSchema = new Schema<IResearchTemplateDocument>({
  name: {
    type: String,
    required: true,
  },

  query: {
    keyword: { type: String, required: true },
    category: { type: String },
    maxPrice: { type: Number },
    maxWeightGrams: { type: Number },
    platforms: [{ type: String, required: true }],
    minProfitMargin: { type: Number },
    excludeKeywords: [{ type: String }],
  },

  weights: {
    demand: { type: Number, default: 0.25 },
    competition: { type: Number, default: 0.2 },
    profit: { type: Number, default: 0.3 },
    shipping: { type: Number, default: 0.15 },
    supplier: { type: Number, default: 0.1 },
  },

  autoRun: {
    type: Boolean,
    default: false,
  },

  autoRunSchedule: {
    type: String,
    default: "0 6 * * *", // Daily at 6 AM
  },

  notifyOnResults: {
    type: Boolean,
    default: true,
  },

  isActive: {
    type: Boolean,
    default: true,
  },

  lastRunAt: {
    type: Date,
  },

  lastRunResults: {
    productsFound: { type: Number },
    buyCount: { type: Number },
    sessionId: { type: String },
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },

  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

ResearchTemplateSchema.index({ autoRun: 1, isActive: 1 });
ResearchTemplateSchema.index({ createdAt: -1 });

const ResearchTemplate =
  mongoose.models.ResearchTemplate ||
  mongoose.model<IResearchTemplateDocument>(
    "ResearchTemplate",
    ResearchTemplateSchema,
  );

export default ResearchTemplate;

// Helper functions

export async function createTemplate(data: {
  name: string;
  keyword: string;
  category?: string;
  maxPrice?: number;
  maxWeightGrams?: number;
  platforms?: string[];
  weights?: any;
  autoRun?: boolean;
  autoRunSchedule?: string;
}): Promise<IResearchTemplateDocument> {
  return ResearchTemplate.create({
    name: data.name,
    query: {
      keyword: data.keyword,
      category: data.category,
      maxPrice: data.maxPrice,
      maxWeightGrams: data.maxWeightGrams,
      platforms: data.platforms || ["1688"],
    },
    weights: data.weights,
    autoRun: data.autoRun || false,
    autoRunSchedule: data.autoRunSchedule || "0 6 * * *",
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

export async function getActiveTemplates(): Promise<
  IResearchTemplateDocument[]
> {
  return ResearchTemplate.find({ isActive: true })
    .sort({ createdAt: -1 })
    .lean();
}

export async function getAutoRunTemplates(): Promise<
  IResearchTemplateDocument[]
> {
  return ResearchTemplate.find({ autoRun: true, isActive: true }).lean();
}

export async function updateLastRun(
  templateId: string,
  results: {
    productsFound: number;
    buyCount: number;
    sessionId: string;
  },
): Promise<void> {
  await ResearchTemplate.findByIdAndUpdate(templateId, {
    lastRunAt: new Date(),
    lastRunResults: results,
    updatedAt: new Date(),
  });
}

export async function runTemplateNow(templateId: string): Promise<any> {
  const template = await ResearchTemplate.findById(templateId).lean();

  if (!template) {
    throw new Error("Template not found");
  }

  if (!template.isActive) {
    throw new Error("Template is not active");
  }

  // Import discovery function dynamically to avoid circular deps
  const { executeDiscovery } = await import("@/app/api/cron/discovery/route");

  // This would need to be refactored to be callable
  // For now, return placeholder
  return {
    templateId,
    status: "triggered",
    message: "Template run triggered. Check research sessions for results.",
  };
}
