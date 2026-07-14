import mongoose, { Schema, Document } from "mongoose";
import { IProduct } from "@/types";
import { Marketplace } from "@/types/marketplace";

interface IProductDocument extends IProduct, Document {}

const ProductFingerprintSchema = new Schema(
  {
    normalizedTitle: { type: String, required: true },
    titleWords: [{ type: String }],
    category: { type: String, required: true },
    weightGrams: Number,
    priceRange: {
      type: String,
      required: true,
      enum: ["under-10", "10-50", "50-100", "100-500", "500-plus"],
    },
  },
  { _id: false },
);

const ProductListingRefSchema = new Schema(
  {
    listingId: { type: String, required: true },
    platform: {
      type: String,
      required: true,
      enum: Object.values(Marketplace),
    },
    isPrimary: { type: Boolean, default: false },
  },
  { _id: false },
);

const ProductCurrentFactsSchema = new Schema(
  {
    bestPrice: { type: Number, required: true },
    bestPriceCurrency: { type: String, required: true },
    bestPriceSource: {
      type: String,
      required: true,
      enum: Object.values(Marketplace),
    },
    weightGrams: Number,
    topSupplier: { type: String, required: true },
    totalSales: Number,
  },
  { _id: false },
);

const ProductSchema = new Schema<IProductDocument>({
  title: { type: String, required: true },
  slug: { type: String, required: true, unique: true, index: true },
  category: { type: String, required: true, index: true },

  fingerprint: { type: ProductFingerprintSchema, required: true },
  listings: [ProductListingRefSchema],
  currentFacts: { type: ProductCurrentFactsSchema, required: true },

  status: {
    type: String,
    required: true,
    enum: [
      "discovered",
      "researched",
      "saved",
      "ordered",
      "in_transit",
      "listed",
      "selling",
      "discontinued",
    ],
    default: "discovered",
    index: true,
  },

  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

ProductSchema.index({
  "fingerprint.normalizedTitle": "text",
  title: "text",
});
ProductSchema.index({ "currentFacts.bestPrice": 1 });
ProductSchema.index({ status: 1, createdAt: -1 });

const Product =
  mongoose.models.Product ||
  mongoose.model<IProductDocument>("Product", ProductSchema);

export default Product;
