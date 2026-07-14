import mongoose, { Schema, Document } from "mongoose";
import { IEvent } from "@/types";

interface IEventDocument extends IEvent, Document {}

const EventSchema = new Schema<IEventDocument>({
  aggregateType: {
    type: String,
    required: true,
    enum: ["product", "procurement_order", "shipment", "listing"],
    index: true,
  },

  aggregateId: {
    type: String,
    required: true,
    index: true,
  },

  type: {
    type: String,
    required: true,
    index: true,
  },
  // Product events: PRODUCT_DISCOVERED, PRODUCT_RESEARCHED, PRODUCT_SAVED,
  //   PRODUCT_ORDERED, PRODUCT_LISTED, PRODUCT_SELLING, PRODUCT_DISCONTINUED
  // Procurement events: ORDER_CREATED, QUOTE_RECEIVED, PAYMENT_SENT,
  //   SUPPLIER_PAID, WAREHOUSE_RECEIVED, INSPECTED, CONSOLIDATED,
  //   SHIPPED, CUSTOMS_CLEARED, ARRIVED, CANCELLED
  // Shipment events: SHIPMENT_CREATED, STATUS_UPDATED, DELIVERED

  payload: {
    type: Schema.Types.Mixed,
    required: true,
  },

  occurredAt: {
    type: Date,
    required: true,
    default: Date.now,
    index: true,
  },

  source: {
    type: String,
    required: true,
    default: "system",
  },
  // 'user_action', 'scraper', 'webhook', 'cron', 'system'

  metadata: {
    type: Schema.Types.Mixed,
  },
});

// Compound indexes for querying event streams
EventSchema.index({ aggregateType: 1, aggregateId: 1, occurredAt: 1 });
EventSchema.index({ type: 1, occurredAt: -1 });
EventSchema.index({ occurredAt: -1 });

const Event =
  mongoose.models.Event || mongoose.model<IEventDocument>("Event", EventSchema);

export default Event;

// Helper functions for event sourcing

export async function appendEvent(
  eventData: Omit<IEvent, "_id">,
): Promise<IEventDocument> {
  return Event.create(eventData);
}

export async function getEventStream(
  aggregateType: string,
  aggregateId: string,
): Promise<IEventDocument[]> {
  return Event.find({ aggregateType, aggregateId })
    .sort({ occurredAt: 1 })
    .lean();
}

export async function getLatestEvent(
  aggregateType: string,
  aggregateId: string,
): Promise<IEventDocument | null> {
  return Event.findOne({ aggregateType, aggregateId })
    .sort({ occurredAt: -1 })
    .lean();
}

// Rebuild product state from events
export async function rebuildProductState(productId: string): Promise<{
  status: string;
  events: IEventDocument[];
}> {
  const events = await getEventStream("product", productId);

  let status = "discovered";

  for (const event of events) {
    switch (event.type) {
      case "PRODUCT_RESEARCHED":
        status = "researched";
        break;
      case "PRODUCT_SAVED":
        status = "saved";
        break;
      case "PRODUCT_ORDERED":
        status = "ordered";
        break;
      case "PRODUCT_IN_TRANSIT":
        status = "in_transit";
        break;
      case "PRODUCT_LISTED":
        status = "listed";
        break;
      case "PRODUCT_SELLING":
        status = "selling";
        break;
      case "PRODUCT_DISCONTINUED":
        status = "discontinued";
        break;
    }
  }

  return { status, events };
}
