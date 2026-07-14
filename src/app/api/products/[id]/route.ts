import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Product from "@/models/Product";
import Listing from "@/models/Listing";
import ResearchSession from "@/models/ResearchSession";
import {
  getAggregateHistory,
  rebuildAggregateState,
} from "@/lib/events/emitter";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    await connectDB();

    const { id } = params;

    const product = await Product.findById(id).lean();

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    // Get all listings
    const listings = await Listing.find({
      productId: id,
      isLatestSnapshot: true,
    })
      .sort({ scrapedAt: -1 })
      .lean();

    // Get research sessions
    const sessions = await ResearchSession.find({
      $or: [
        { listingIds: { $in: listings.map((l) => l._id.toString()) } },
        { savedProductId: id },
      ],
    })
      .sort({ createdAt: -1 })
      .lean();

    // Get event history
    const events = await getAggregateHistory("product", id);

    // Rebuild state from events
    const derivedState = await rebuildAggregateState(
      "product",
      id,
      (state: any, event: any) => {
        if (!state) {
          return {
            status: "discovered",
            events: [event],
          };
        }
        // Update status based on event type
        const statusMap: { [key: string]: string } = {
          PRODUCT_DISCOVERED: "discovered",
          PRODUCT_RESEARCHED: "researched",
          PRODUCT_SAVED: "saved",
          PRODUCT_ORDERED: "ordered",
          PRODUCT_IN_TRANSIT: "in_transit",
          PRODUCT_LISTED: "listed",
          PRODUCT_SELLING: "selling",
          PRODUCT_DISCONTINUED: "discontinued",
        };
        return {
          ...state,
          status: statusMap[event.type] || state.status,
          events: [...state.events, event],
        };
      },
    );

    // Price history
    const priceHistory = await Listing.find({
      productId: id,
      platform: listings[0]?.platform,
    })
      .sort({ scrapedAt: 1 })
      .select("price.value scrapedAt")
      .lean();

    return NextResponse.json({
      success: true,
      product: {
        id: product._id,
        title: product.title,
        slug: product.slug,
        category: product.category,
        status: product.status,
        derivedStatus: derivedState?.status,
        fingerprint: product.fingerprint,
        currentFacts: product.currentFacts,
      },
      listings: listings.map((l) => ({
        id: l._id,
        platform: l.platform,
        platformListingId: l.platformListingId,
        url: l.url,
        title: l.title?.value,
        price: l.price?.value,
        currency: l.currency?.value,
        weightGrams: l.weightGrams?.value,
        moq: l.moq?.value,
        sales: l.sales?.value,
        reviews: l.reviews?.value,
        reviewScore: l.reviewScore?.value,
        inStock: l.inStock?.value,
        sellerName: l.sellerName?.value,
        sellerRating: l.sellerRating?.value,
        sellerYears: l.sellerYears?.value,
        scrapedAt: l.scrapedAt,
      })),
      researchHistory: sessions.map((s) => ({
        id: s._id,
        keyword: s.query.keyword,
        status: s.status,
        overallScore: s.analysis?.[0]?.overallScore,
        verdict: s.recommendation?.[0]?.verdict,
        confidence: s.recommendation?.[0]?.confidence,
        reasoning: s.recommendation?.[0]?.reasoning,
        userDecision: s.userDecision,
        createdAt: s.createdAt,
      })),
      priceHistory: priceHistory.map((p) => ({
        price: p.price?.value,
        date: p.scrapedAt,
      })),
      events: events.map((e) => ({
        type: e.type,
        occurredAt: e.occurredAt,
        source: e.source,
        payload: e.payload,
      })),
      eventCount: events.length,
    });
  } catch (error) {
    console.error("[API Products ID GET] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch product" },
      { status: 500 },
    );
  }
}

// PATCH: Update product status
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    await connectDB();

    const { id } = params;
    const body = await request.json();
    const { status, title, category } = body;

    const product = await Product.findById(id).lean();

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const update: any = {};
    if (status) update.status = status;
    if (title) {
      update.title = title;
      update.slug = generateSlug(title);
    }
    if (category) update.category = category;
    update.updatedAt = new Date();

    const updated = await Product.findByIdAndUpdate(id, update, {
      new: true,
    }).lean();

    // Emit event if status changed
    if (status && status !== product.status) {
      const { emitProductEvent } = await import("@/lib/events/emitter");
      const eventType = `PRODUCT_${status.toUpperCase()}`;
      await emitProductEvent(
        id,
        eventType,
        { previousStatus: product.status },
        "user_action",
      );
    }

    return NextResponse.json({
      success: true,
      product: {
        id: updated?._id,
        title: updated?.title,
        status: updated?.status,
        updatedAt: updated?.updatedAt,
      },
    });
  } catch (error) {
    console.error("[API Products ID PATCH] Error:", error);
    return NextResponse.json(
      { error: "Failed to update product" },
      { status: 500 },
    );
  }
}

function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .substring(0, 60);
}
