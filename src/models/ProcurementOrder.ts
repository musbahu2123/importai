import mongoose, { Schema, Document } from "mongoose";
import { IProcurementOrder, ProcurementQuoteBreakdown } from "@/types";

interface IProcurementOrderDocument extends IProcurementOrder, Document {}

const QuoteBreakdownSchema = new Schema<ProcurementQuoteBreakdown>(
  {
    productCost: { type: Number, required: true },
    agentFee: { type: Number, required: true },
    shippingEstimate: { type: Number, required: true },
    total: { type: Number, required: true },
    currency: { type: String, required: true, default: "NGN" },
  },
  { _id: false },
);

const StatusHistorySchema = new Schema(
  {
    status: {
      type: String,
      required: true,
      enum: [
        "draft",
        "quoted",
        "approved",
        "paid",
        "purchased",
        "warehouse",
        "inspected",
        "consolidated",
        "shipped",
        "customs",
        "arrived",
        "cancelled",
      ],
    },
    note: { type: String, default: "" },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const ProcurementOrderSchema = new Schema<IProcurementOrderDocument>({
  productId: {
    type: String,
    required: true,
    index: true,
  },

  method: {
    type: String,
    required: true,
    enum: ["direct", "agent"],
  },

  agentId: {
    type: String,
    index: true,
  },

  productUrl: {
    type: String,
    required: true,
  },

  quantity: {
    type: Number,
    required: true,
    min: 1,
  },

  variant: {
    type: String,
  },

  maxPricePerUnit: {
    type: Number,
  },

  status: {
    type: String,
    required: true,
    enum: [
      "draft",
      "quoted",
      "approved",
      "paid",
      "purchased",
      "warehouse",
      "inspected",
      "consolidated",
      "shipped",
      "customs",
      "arrived",
      "cancelled",
    ],
    default: "draft",
    index: true,
  },

  statusHistory: [StatusHistorySchema],

  quoteBreakdown: {
    type: QuoteBreakdownSchema,
  },

  invoiceUrl: {
    type: String,
  },

  inspectionPhotos: [
    {
      type: String,
    },
  ],

  trackingNumber: {
    type: String,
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

// Indexes
ProcurementOrderSchema.index({ status: 1, createdAt: -1 });
ProcurementOrderSchema.index({ productId: 1, status: 1 });
ProcurementOrderSchema.index({ agentId: 1, status: 1 });

// Pre-save hook to push status history
ProcurementOrderSchema.pre("save", function (next) {
  if (this.isModified("status")) {
    this.statusHistory.push({
      status: this.status,
      note:
        this.statusHistory.length === 0
          ? "Order created"
          : `Status changed to ${this.status}`,
      changedAt: new Date(),
    });
  }
  this.updatedAt = new Date();
  next();
});

const ProcurementOrder =
  mongoose.models.ProcurementOrder ||
  mongoose.model<IProcurementOrderDocument>(
    "ProcurementOrder",
    ProcurementOrderSchema,
  );

export default ProcurementOrder;

// Helper functions

export async function createProcurementOrder(
  data: Omit<IProcurementOrder, "_id" | "createdAt" | "updatedAt">,
): Promise<IProcurementOrderDocument> {
  return ProcurementOrder.create({
    ...data,
    statusHistory: [
      {
        status: data.status || "draft",
        note: "Order created",
        changedAt: new Date(),
      },
    ],
  });
}

export async function updateProcurementStatus(
  orderId: string,
  status: IProcurementOrder["status"],
  note?: string,
): Promise<IProcurementOrderDocument | null> {
  return ProcurementOrder.findByIdAndUpdate(
    orderId,
    {
      status,
      $push: {
        statusHistory: {
          status,
          note: note || `Status updated to ${status}`,
          changedAt: new Date(),
        },
      },
    },
    { new: true },
  );
}

export async function getProcurementTimeline(
  orderId: string,
): Promise<IProcurementOrderDocument | null> {
  return ProcurementOrder.findById(orderId)
    .select(
      "status statusHistory quoteBreakdown trackingNumber createdAt updatedAt",
    )
    .lean();
}
