export interface IEvent {
  _id: string;
  aggregateType: "product" | "procurement_order" | "shipment" | "listing";
  aggregateId: string;
  type: string;
  payload: any;
  occurredAt: Date;
  source: string;
  metadata?: Record<string, any>;
}
