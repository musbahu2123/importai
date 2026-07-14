import mongoose, { Schema, Document } from "mongoose";
import { IShippingCompany } from "@/types";

interface IShippingCompanyDocument extends IShippingCompany, Document {}

const ShippingCompanySchema = new Schema<IShippingCompanyDocument>({
  name: {
    type: String,
    required: true,
  },

  slug: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },

  contact: {
    whatsapp: { type: String, required: true },
    phone: { type: String },
    email: { type: String },
    website: { type: String },
  },

  warehouseAddress: {
    chinese: { type: String, required: true },
    english: { type: String, required: true },
    city: { type: String, required: true, default: "Guangzhou" },
  },

  rates: {
    air: {
      pricePerKg: { type: Number },
      minWeightKg: { type: Number },
      deliveryDays: { type: Number },
      notes: { type: String },
    },
    sea: {
      pricePerCbm: { type: Number },
      deliveryDays: { type: Number },
      notes: { type: String },
    },
  },

  services: {
    procurement: { type: Boolean, default: false },
    consolidation: { type: Boolean, default: false },
    inspection: { type: Boolean, default: false },
    customsClearing: { type: Boolean, default: false },
  },

  notes: {
    type: String,
    default: "",
  },

  rating: {
    type: Number,
    min: 1,
    max: 5,
    default: 3,
  },

  isActive: {
    type: Boolean,
    default: true,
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

ShippingCompanySchema.index({ isActive: 1, rating: -1 });

const ShippingCompany =
  mongoose.models.ShippingCompany ||
  mongoose.model<IShippingCompanyDocument>(
    "ShippingCompany",
    ShippingCompanySchema,
  );

export default ShippingCompany;
