import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import ProcurementOrder, {
  createProcurementOrder,
} from "@/models/ProcurementOrder";
import Product from "@/models/Product";
import ShippingCompany from "@/models/ShippingCompany";
import { emitProcurementEvent } from "@/lib/events/emitter";
import { calculateLandedCost } from "@/lib/pricing/landed-cost";

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();
    const { productId, method, quantity, agentId, variant, maxPricePerUnit } =
      body;

    if (!productId || !method || !quantity) {
      return NextResponse.json(
        { error: "productId, method, and quantity are required" },
        { status: 400 },
      );
    }

    if (method !== "direct" && method !== "agent") {
      return NextResponse.json(
        { error: 'method must be "direct" or "agent"' },
        { status: 400 },
      );
    }

    // Verify product exists
    const product = await Product.findById(productId).lean();
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    // Get primary listing for URL and pricing
    const Listing = (await import("@/models/Listing")).default;
    const primaryListing = await Listing.findOne({
      productId: product._id.toString(),
      isLatestSnapshot: true,
    }).lean();

    if (!primaryListing) {
      return NextResponse.json(
        { error: "No active listing found for product" },
        { status: 404 },
      );
    }

    // Validate agent if method is agent
    if (method === "agent" && agentId) {
      const agent = await ShippingCompany.findById(agentId).lean();
      if (!agent) {
        return NextResponse.json({ error: "Agent not found" }, { status: 404 });
      }
      if (!agent.services.procurement) {
        return NextResponse.json(
          { error: "Selected agent does not offer procurement services" },
          { status: 400 },
        );
      }
    }

    // Create procurement order
    const order = await createProcurementOrder({
      productId,
      method,
      quantity,
      agentId: method === "agent" ? agentId : undefined,
      productUrl: primaryListing.url,
      variant,
      maxPricePerUnit,
      status: "draft",
    });

    // Emit event
    await emitProcurementEvent(
      order._id.toString(),
      "ORDER_CREATED",
      {
        productId,
        method,
        quantity,
        agentId,
        productUrl: primaryListing.url,
      },
      "user_action",
    );

    // Pre-calculate landed cost estimate
    const landedCost = await calculateLandedCost({
      supplierPrice: primaryListing.price.value,
      supplierCurrency: primaryListing.currency.value,
      quantity,
      weightKg: (primaryListing.weightGrams?.value || 500) / 1000,
      dimensions: primaryListing.dimensions?.value,
      shippingMethod: "air",
      shippingCompanyId: agentId,
    });

    return NextResponse.json({
      success: true,
      order: {
        id: order._id,
        productId: order.productId,
        method: order.method,
        quantity: order.quantity,
        status: order.status,
        productUrl: order.productUrl,
        createdAt: order.createdAt,
      },
      estimate: {
        costPerUnit: landedCost.costPerUnit,
        sellingPrice: landedCost.sellingPrice,
        profitPerUnit: landedCost.profitPerUnit,
        marginPercent: landedCost.marginPercent,
        roiPercent: landedCost.roiPercent,
        totalInvestment: landedCost.totalLandedCost,
      },
      nextSteps:
        method === "agent"
          ? 'Contact agent on WhatsApp with product link. Update status to "quoted" when they reply.'
          : 'Contact supplier directly. Update status to "paid" after payment.',
    });
  } catch (error) {
    console.error("[API Procurement POST] Error:", error);
    return NextResponse.json(
      { error: "Failed to create procurement order" },
      { status: 500 },
    );
  }
}

// GET: List procurement orders
export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const productId = searchParams.get("productId");
    const method = searchParams.get("method");
    const limit = parseInt(searchParams.get("limit") || "20");
    const page = parseInt(searchParams.get("page") || "1");

    const query: any = {};
    if (status) query.status = status;
    if (productId) query.productId = productId;
    if (method) query.method = method;

    const orders = await ProcurementOrder.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    const total = await ProcurementOrder.countDocuments(query);

    return NextResponse.json({
      success: true,
      orders: orders.map((o) => ({
        id: o._id,
        productId: o.productId,
        method: o.method,
        quantity: o.quantity,
        status: o.status,
        agentId: o.agentId,
        trackingNumber: o.trackingNumber,
        quoteBreakdown: o.quoteBreakdown,
        createdAt: o.createdAt,
        updatedAt: o.updatedAt,
      })),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("[API Procurement GET] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch procurement orders" },
      { status: 500 },
    );
  }
}
