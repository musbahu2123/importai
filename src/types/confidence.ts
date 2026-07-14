export interface ConfidenceField<T> {
  value: T;
  confidence: number;
  source: string;
  extractedAt: Date;
}
