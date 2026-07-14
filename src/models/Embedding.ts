import mongoose, { Schema, Document } from "mongoose";

interface IEmbeddingDocument extends Document {
  entityType:
    | "product"
    | "listing"
    | "knowledge_base"
    | "supplier"
    | "research_session";
  entityId: string;
  model: string;
  vector: number[];
  createdAt: Date;
}

const EmbeddingSchema = new Schema<IEmbeddingDocument>({
  entityType: {
    type: String,
    required: true,
    enum: [
      "product",
      "listing",
      "knowledge_base",
      "supplier",
      "research_session",
    ],
    index: true,
  },

  entityId: {
    type: String,
    required: true,
    index: true,
  },

  model: {
    type: String,
    required: true,
    default: "text-embedding-3-small",
  },

  vector: {
    type: [Number],
    required: true,
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Compound index for lookups
EmbeddingSchema.index({ entityType: 1, entityId: 1 });
EmbeddingSchema.index({ model: 1 });

const Embedding =
  mongoose.models.Embedding ||
  mongoose.model<IEmbeddingDocument>("Embedding", EmbeddingSchema);

export default Embedding;

// Helper functions

export async function saveEmbedding(
  entityType: string,
  entityId: string,
  vector: number[],
  model: string = "text-embedding-3-small",
): Promise<IEmbeddingDocument> {
  // Upsert: replace existing embedding for this entity
  await Embedding.findOneAndDelete({ entityType, entityId });

  return Embedding.create({
    entityType,
    entityId,
    vector,
    model,
    createdAt: new Date(),
  });
}

export async function getEmbedding(
  entityType: string,
  entityId: string,
): Promise<IEmbeddingDocument | null> {
  return Embedding.findOne({ entityType, entityId }).lean();
}

export async function findSimilar(
  vector: number[],
  entityType?: string,
  limit: number = 10,
  minSimilarity: number = 0.7,
): Promise<{ embedding: IEmbeddingDocument; similarity: number }[]> {
  // For V1, use cosine similarity in application code
  // V2: Use MongoDB Atlas Vector Search or Pinecone

  const query: any = {};
  if (entityType) query.entityType = entityType;

  const embeddings = await Embedding.find(query).lean();

  const scored = embeddings.map((emb) => ({
    embedding: emb,
    similarity: cosineSimilarity(vector, emb.vector),
  }));

  return scored
    .filter((s) => s.similarity >= minSimilarity)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit);
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error("Vectors must have same dimension");
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  if (normA === 0 || normB === 0) return 0;

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

export async function deleteEmbeddingsForEntity(
  entityType: string,
  entityId: string,
): Promise<void> {
  await Embedding.deleteMany({ entityType, entityId });
}

export async function generateAndSaveEmbedding(
  text: string,
  entityType: string,
  entityId: string,
  openai: any,
): Promise<IEmbeddingDocument> {
  const response = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text,
  });

  const vector = response.data[0].embedding;

  return saveEmbedding(entityType, entityId, vector);
}
