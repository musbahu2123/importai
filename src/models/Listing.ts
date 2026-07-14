import mongoose, { Schema, Document } from "mongoose";
import { RawListing } from "@/types";
import { Marketplace } from "@/types/marketplace";

interface IListingDocument extends RawListing, Document {
  productId?: string;
  isLatestSnapshot: boolean;
  previousSnapshotId?: string;
}

const ConfidenceFieldSchema = new Schema(
  {
    value: Schema.Types.Mixed,
    confidence: { type: Number, required: true, min: 0, max: 1 },
    source: { type: String, required: true },
    extractedAt: { type: Date, required: true },
  },
  { _id: false },
);

const ListingSchema = new Schema<IListingDocument>({
  platform: {
    type: String,
    required: true,
    enum: Object.values(Marketplace),
  },
  platformListingId: { type: String, required: true },
  url: { type: String, required: true },

  title: { type: ConfidenceFieldSchema, required: true },
  price: { type: ConfidenceFieldSchema, required: true },
  currency: { type: ConfidenceFieldSchema, required: true },
  images: { type: ConfidenceFieldSchema, required: true },
  weightGrams: { type: ConfidenceFieldSchema },
  dimensions: {
    type: new Schema(
      {
        value: {
          l: Number,
          w: Number,
          h: Number,
        },
        confidence: Number,
        source: String,
        extractedAt: Date,
      },
      { _id: false },
    ),
  },
  moq: { type: ConfidenceFieldSchema },
  sales: { type: ConfidenceFieldSchema },
  reviews: { type: ConfidenceFieldSchema },
  reviewScore: { type: ConfidenceFieldSchema },
  inStock: { type: ConfidenceFieldSchema },

  sellerName: { type: ConfidenceFieldSchema, required: true },
  sellerId: { type: String, required: true },
  sellerRating: { type: ConfidenceFieldSchema },
  sellerYears: { type: ConfidenceFieldSchema },
  sellerOrders: { type: ConfidenceFieldSchema },

  platformData: { type: Schema.Types.Mixed },

  productId: { type: String, index: true },
  isLatestSnapshot: { type: Boolean, default: true, index: true },
  previousSnapshotId: { type: String },

  scrapedAt: { type: Date, required: true, default: Date.now },
  createdAt: { type: Date, default: Date.now },
});

ListingSchema.index({
  platform: 1,
  platformListingId: 1,
  isLatestSnapshot: 1,
});
ListingSchema.index({ productId: 1, isLatestSnapshot: 1 });
ListingSchema.index({ scrapedAt: -1 });

const Listing =
  mongoose.models.Listing ||
  mongoose.model<IListingDocument>("Listing", ListingSchema);

export default Listing;
