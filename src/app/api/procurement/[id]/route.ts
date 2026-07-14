import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import ProcurementOrder, {
  updateProcurementStatus,
  getProcurementTimeline,
} from "@/models/ProcurementOrder";
import { emitProcurementEvent } from "@/lib/events/emitter";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    await connectDB();

    const { id } = params;

    const order = await getProcurementTimeline(id);

    if (!order) {
      return NextResponse.json(
        { error: "Procurement order not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      order: {
        id: order._id,
        productId: order.productId,
        method: order.method,
        quantity: order.quantity,
        variant: order.variant,
        maxPricePerUnit: order.maxPricePerUnit,
        status: order.status,
        statusHistory: order.statusHistory,
        quoteBreakdown: order.quoteBreakdown,
        invoiceUrl: order.invoiceUrl,
        inspectionPhotos: order.inspectionPhotos,
        trackingNumber: order.trackingNumber,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
      },
    });
  } catch (error) {
    console.error("[API Procurement ID GET] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch procurement order" },
      { status: 500 },
    );
  }
}

// PATCH: Update procurement order (status, quote, etc.)
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    await connectDB();

    const { id } = params;
    const body = await request.json();

    const {
      status,
      note,
      quoteBreakdown,
      invoiceUrl,
      inspectionPhotos,
      trackingNumber,
    } = body;

    const order = await ProcurementOrder.findById(id).lean();

    if (!order) {
      return NextResponse.json(
        { error: "Procurement order not found" },
        { status: 404 },
      );
    }

    // Validate status transition
    const validTransitions: { [key: string]: string[] } = {
      draft: ["quoted", "cancelled"],
      quoted: ["approved", "cancelled"],
      approved: ["paid", "cancelled"],
      paid: ["purchased", "cancelled"],
      purchased: ["warehouse", "cancelled"],
      warehouse: ["inspected", "cancelled"],
      inspected: ["consolidated", "shipped", "cancelled"],
      consolidated: ["shipped", "cancelled"],
      shipped: ["customs", "cancelled"],
      customs: ["arrived", "cancelled"],
      arrived: [],
      cancelled: [],
    };

    if (status) {
      const currentStatus = order.status;
      const allowed = validTransitions[currentStatus] || [];

      if (!allowed.includes(status)) {
        return NextResponse.json(
          {
            error: `Invalid status transition`,
            current: currentStatus,
            requested: status,
            allowed,
          },
          { status: 400 },
        );
      }

      // Update status
      await updateProcurementStatus(id, status, note);

      // Emit event
      const eventType = `PROCUREMENT_${status.toUpperCase()}`;
      await emitProcurementEvent(
        id,
        eventType,
        {
          previousStatus: currentStatus,
          newStatus: status,
          note,
          quoteBreakdown,
          trackingNumber,
        },
        "user_action",
      );
    }

    // Update other fields
    const update: any = {};
    if (quoteBreakdown) update.quoteBreakdown = quoteBreakdown;
    if (invoiceUrl) update.invoiceUrl = invoiceUrl;
    if (inspectionPhotos) update.inspectionPhotos = inspectionPhotos;
    if (trackingNumber) update.trackingNumber = trackingNumber;

    if (Object.keys(update).length > 0) {
      await ProcurementOrder.findByIdAndUpdate(id, update);
    }

    const updated = await ProcurementOrder.findById(id).lean();

    return NextResponse.json({
      success: true,
      order: {
        id: updated?._id,
        status: updated?.status,
        statusHistory: updated?.statusHistory,
        quoteBreakdown: updated?.quoteBreakdown,
        trackingNumber: updated?.trackingNumber,
      },
      message: status
        ? `Status updated from ${order.status} to ${status}`
        : "Order updated",
    });
  } catch (error) {
    console.error("[API Procurement ID PATCH] Error:", error);
    return NextResponse.json(
      { error: "Failed to update procurement order" },
      { status: 500 },
    );
  }
}

// DELETE: Cancel order (only if not yet paid)
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    await connectDB();

    const { id } = params;

    const order = await ProcurementOrder.findById(id).lean();

    if (!order) {
      return NextResponse.json(
        { error: "Procurement order not found" },
        { status: 404 },
      );
    }

    // Can only cancel if not yet paid
    const cancellableStatuses = ["draft", "quoted", "approved"];
    if (!cancellableStatuses.includes(order.status)) {
      return NextResponse.json(
        {
          error: "Cannot cancel order at this stage",
          status: order.status,
          message: "Orders can only be cancelled before payment is sent.",
        },
        { status: 400 },
      );
    }

    await updateProcurementStatus(id, "cancelled", "Cancelled by user");

    await emitProcurementEvent(
      id,
      "PROCUREMENT_CANCELLED",
      { previousStatus: order.status, reason: "User cancelled" },
      "user_action",
    );

    return NextResponse.json({
      success: true,
      message: "Order cancelled successfully",
    });
  } catch (error) {
    console.error("[API Procurement ID DELETE] Error:", error);
    return NextResponse.json(
      { error: "Failed to cancel procurement order" },
      { status: 500 },
    );
  }
}
