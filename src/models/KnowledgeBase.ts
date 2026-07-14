import mongoose, { Schema, Document } from "mongoose";
import { IKnowledgeBase } from "@/types";

interface IKnowledgeBaseDocument extends IKnowledgeBase, Document {}

const KnowledgeBaseSchema = new Schema<IKnowledgeBaseDocument>({
  type: {
    type: String,
    required: true,
    enum: ["rejection", "lesson", "win", "supplier_note"],
    index: true,
  },

  researchSessionId: {
    type: String,
    index: true,
  },

  productId: {
    type: String,
    index: true,
  },

  supplierId: {
    type: String,
    index: true,
  },

  question: {
    type: String,
    required: true,
  },

  answer: {
    type: String,
    required: true,
  },

  embeddingId: {
    type: String,
  },

  tags: [
    {
      type: String,
    },
  ],

  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

// Text search index
KnowledgeBaseSchema.index({ question: "text", answer: "text", tags: "text" });
KnowledgeBaseSchema.index({ type: 1, createdAt: -1 });

const KnowledgeBase =
  mongoose.models.KnowledgeBase ||
  mongoose.model<IKnowledgeBaseDocument>("KnowledgeBase", KnowledgeBaseSchema);

export default KnowledgeBase;

// Helper functions

export async function saveLesson(data: {
  type: "rejection" | "lesson" | "win" | "supplier_note";
  question: string;
  answer: string;
  researchSessionId?: string;
  productId?: string;
  supplierId?: string;
  tags?: string[];
}): Promise<IKnowledgeBaseDocument> {
  return KnowledgeBase.create({
    ...data,
    tags: data.tags || [],
    createdAt: new Date(),
  });
}

export async function queryKnowledge(
  query: string,
  limit: number = 10,
): Promise<IKnowledgeBaseDocument[]> {
  // Try text search first
  const textResults = await KnowledgeBase.find(
    { $text: { $search: query } },
    { score: { $meta: "textScore" } },
  )
    .sort({ score: { $meta: "textScore" } })
    .limit(limit)
    .lean();

  if (textResults.length > 0) {
    return textResults;
  }

  // Fallback: regex search on question and answer
  return KnowledgeBase.find({
    $or: [
      { question: { $regex: query, $options: "i" } },
      { answer: { $regex: query, $options: "i" } },
      { tags: { $in: query.split(/\s+/) } },
    ],
  })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
}

export async function getLessonsByType(
  type: "rejection" | "lesson" | "win" | "supplier_note",
  limit: number = 20,
): Promise<IKnowledgeBaseDocument[]> {
  return KnowledgeBase.find({ type })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
}

export async function getRejectionReasons(
  productId?: string,
): Promise<string[]> {
  const query: any = { type: "rejection" };
  if (productId) query.productId = productId;

  const rejections = await KnowledgeBase.find(query)
    .sort({ createdAt: -1 })
    .lean();

  return rejections.map((r) => r.answer);
}

// Auto-generate knowledge entry from research session rejection
export async function autoSaveRejection(
  researchSessionId: string,
  productId: string,
  reason: string,
): Promise<IKnowledgeBaseDocument> {
  return saveLesson({
    type: "rejection",
    question: `Why was product ${productId} rejected?`,
    answer: reason,
    researchSessionId,
    productId,
    tags: ["rejection", "auto-generated", "research"],
  });
}

// Auto-generate win entry from successful product
export async function autoSaveWin(
  productId: string,
  profit: number,
  margin: number,
  notes: string,
): Promise<IKnowledgeBaseDocument> {
  return saveLesson({
    type: "win",
    question: `What made product ${productId} successful?`,
    answer: `Profit: ₦${profit}, Margin: ${margin}%. ${notes}`,
    productId,
    tags: ["win", "auto-generated", "success"],
  });
}
