import Event, {
  appendEvent,
  getEventStream,
  getLatestEvent,
} from "@/models/Event";
import { IEvent } from "@/types";

// Event types for each aggregate
export const PRODUCT_EVENTS = {
  DISCOVERED: "PRODUCT_DISCOVERED",
  RESEARCHED: "PRODUCT_RESEARCHED",
  SAVED: "PRODUCT_SAVED",
  ORDERED: "PRODUCT_ORDERED",
  IN_TRANSIT: "PRODUCT_IN_TRANSIT",
  LISTED: "PRODUCT_LISTED",
  SELLING: "PRODUCT_SELLING",
  DISCONTINUED: "PRODUCT_DISCONTINUED",
} as const;

export const PROCUREMENT_EVENTS = {
  ORDER_CREATED: "ORDER_CREATED",
  QUOTE_RECEIVED: "QUOTE_RECEIVED",
  PAYMENT_SENT: "PAYMENT_SENT",
  SUPPLIER_PAID: "SUPPLIER_PAID",
  WAREHOUSE_RECEIVED: "WAREHOUSE_RECEIVED",
  INSPECTED: "INSPECTED",
  CONSOLIDATED: "CONSOLIDATED",
  SHIPPED: "SHIPPED",
  CUSTOMS_CLEARED: "CUSTOMS_CLEARED",
  ARRIVED: "ARRIVED",
  CANCELLED: "CANCELLED",
} as const;

export const LISTING_EVENTS = {
  DISCOVERED: "LISTING_DISCOVERED",
  PRICE_CHANGED: "LISTING_PRICE_CHANGED",
  STOCK_CHANGED: "LISTING_STOCK_CHANGED",
  SNAPSHOT_CREATED: "LISTING_SNAPSHOT_CREATED",
} as const;

// Event emitter
class EventEmitter {
  private listeners: Map<string, ((event: IEvent) => void)[]> = new Map();

  on(eventType: string, callback: (event: IEvent) => void): void {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, []);
    }
    this.listeners.get(eventType)!.push(callback);
  }

  off(eventType: string, callback: (event: IEvent) => void): void {
    const callbacks = this.listeners.get(eventType);
    if (callbacks) {
      this.listeners.set(
        eventType,
        callbacks.filter((cb) => cb !== callback),
      );
    }
  }

  async emit(event: Omit<IEvent, "_id">): Promise<void> {
    // Persist first
    const saved = await appendEvent(event);

    // Then notify listeners
    const callbacks = this.listeners.get(event.type) || [];
    for (const callback of callbacks) {
      try {
        callback(saved);
      } catch (error) {
        console.error(
          `[EventEmitter] Listener failed for ${event.type}:`,
          error,
        );
      }
    }

    // Also notify wildcard listeners
    const wildcards = this.listeners.get("*") || [];
    for (const callback of wildcards) {
      try {
        callback(saved);
      } catch (error) {
        console.error(`[EventEmitter] Wildcard listener failed:`, error);
      }
    }
  }
}

const emitter = new EventEmitter();

// Convenience functions for common events

export async function emitProductEvent(
  productId: string,
  type: string,
  payload: any,
  source: string = "system",
): Promise<void> {
  await emitter.emit({
    aggregateType: "product",
    aggregateId: productId,
    type,
    payload,
    occurredAt: new Date(),
    source,
  });
}

export async function emitProcurementEvent(
  orderId: string,
  type: string,
  payload: any,
  source: string = "system",
): Promise<void> {
  await emitter.emit({
    aggregateType: "procurement_order",
    aggregateId: orderId,
    type,
    payload,
    occurredAt: new Date(),
    source,
  });
}

export async function emitListingEvent(
  listingId: string,
  type: string,
  payload: any,
  source: string = "system",
): Promise<void> {
  await emitter.emit({
    aggregateType: "listing",
    aggregateId: listingId,
    type,
    payload,
    occurredAt: new Date(),
    source,
  });
}

// Rebuild aggregate state from events
export async function rebuildAggregateState<T>(
  aggregateType: string,
  aggregateId: string,
  reducer: (state: T | null, event: IEvent) => T,
): Promise<T | null> {
  const events = await getEventStream(aggregateType, aggregateId);

  if (events.length === 0) return null;

  let state: T | null = null;
  for (const event of events) {
    state = reducer(state, event);
  }

  return state;
}

// Get event stream for debugging
export async function getAggregateHistory(
  aggregateType: string,
  aggregateId: string,
): Promise<IEvent[]> {
  return getEventStream(aggregateType, aggregateId);
}

export { emitter, getEventStream, getLatestEvent };
export default emitter;
