import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import {
  emitProcurementEvent,
  getAggregateHistory,
} from "@/lib/events/emitter";
import ProcurementOrder from "@/models/ProcurementOrder";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    await connectDB();

    const { id } = params;
    const body = await request.json();
    const { type, payload, source = "user_action" } = body;

    if (!type) {
      return NextResponse.json(
        { error: "event type is required" },
        { status: 400 },
      );
    }

    // Verify order exists
    const order = await ProcurementOrder.findById(id).lean();
    if (!order) {
      return NextResponse.json(
        { error: "Procurement order not found" },
        { status: 404 },
      );
    }

    // Emit event
    const event = await emitProcurementEvent(id, type, payload, source);

    // Auto-update status for known event types
    const statusMap: { [key: string]: string } = {
      ORDER_CREATED: "draft",
      QUOTE_RECEIVED: "quoted",
      PAYMENT_SENT: "paid",
      SUPPLIER_PAID: "purchased",
      WAREHOUSE_RECEIVED: "warehouse",
      INSPECTED: "inspected",
      CONSOLIDATED: "consolidated",
      SHIPPED: "shipped",
      CUSTOMS_CLEARED: "customs",
      ARRIVED: "arrived",
    };

    if (statusMap[type]) {
      const { updateProcurementStatus } =
        await import("@/models/ProcurementOrder");
      await updateProcurementStatus(
        id,
        statusMap[type],
        `Auto-updated from event: ${type}`,
      );
    }

    return NextResponse.json({
      success: true,
      event: {
        id: event._id,
        type: event.type,
        aggregateId: event.aggregateId,
        occurredAt: event.occurredAt,
        source: event.source,
      },
      message: `Event ${type} recorded for order ${id}`,
    });
  } catch (error) {
    console.error("[API Procurement Events POST] Error:", error);
    return NextResponse.json(
      { error: "Failed to record event" },
      { status: 500 },
    );
  }
}

// GET: Get event history for this order
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    await connectDB();

    const { id } = params;

    const events = await getAggregateHistory("procurement_order", id);

    return NextResponse.json({
      success: true,
      orderId: id,
      eventCount: events.length,
      events: events.map((e) => ({
        id: e._id,
        type: e.type,
        payload: e.payload,
        occurredAt: e.occurredAt,
        source: e.source,
      })),
    });
  } catch (error) {
    console.error("[API Procurement Events GET] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch event history" },
      { status: 500 },
    );
  }
}
