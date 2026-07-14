import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import ResearchSession from "@/models/ResearchSession";
import Product from "@/models/Product";
import Listing from "@/models/Listing";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    await connectDB();

    const { id } = params;

    const session = await ResearchSession.findById(id).lean();

    if (!session) {
      return NextResponse.json(
        { error: "Research session not found" },
        { status: 404 },
      );
    }

    // Enrich with full product/listing data
    let enrichedResults: any[] = [];

    if (session.status === "completed" && session.listingIds.length > 0) {
      // Get products
      const products = await Product.find({
        _id: { $in: session.listingIds },
      }).lean();

      // Get latest listings for each product
      const productIds = products.map((p) => p._id.toString());
      const listings = await Listing.find({
        productId: { $in: productIds },
        isLatestSnapshot: true,
      }).lean();

      // Map listings to products
      const listingsByProduct: { [key: string]: any[] } = {};
      listings.forEach((l) => {
        if (l.productId) {
          if (!listingsByProduct[l.productId])
            listingsByProduct[l.productId] = [];
          listingsByProduct[l.productId].push(l);
        }
      });

      // Build enriched results with analysis and recommendations
      enrichedResults = products.map((product) => {
        const productAnalysis = session.analysis.find(
          (a: any) => a.listingId === product.listings?.[0]?.listingId,
        );

        const productRecommendation = session.recommendation.find(
          (r: any) => r.listingId === product.listings?.[0]?.listingId,
        );

        return {
          product,
          listings: listingsByProduct[product._id.toString()] || [],
          analysis: productAnalysis,
          recommendation: productRecommendation,
        };
      });

      // Sort by overall score
      enrichedResults.sort((a, b) => {
        const scoreA = a.analysis?.overallScore || 0;
        const scoreB = b.analysis?.overallScore || 0;
        return scoreB - scoreA;
      });
    }

    return NextResponse.json({
      success: true,
      session: {
        _id: session._id,
        query: session.query,
        status: session.status,
        createdAt: session.createdAt,
        completedAt: session.completedAt,
        promptVersion: session.promptVersion,
        scoringWeights: session.scoringWeights,
        userDecision: session.userDecision,
        userDecisionReason: session.userDecisionReason,
        savedProductId: session.savedProductId,
      },
      results: enrichedResults,
      stats: {
        totalProducts: enrichedResults.length,
        buyCount: enrichedResults.filter(
          (r: any) => r.recommendation?.verdict === "BUY",
        ).length,
        watchCount: enrichedResults.filter(
          (r: any) => r.recommendation?.verdict === "WATCH",
        ).length,
        avoidCount: enrichedResults.filter(
          (r: any) => r.recommendation?.verdict === "AVOID",
        ).length,
      },
    });
  } catch (error) {
    console.error("[API Research ID GET] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch research session" },
      { status: 500 },
    );
  }
}

// Update user decision
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    await connectDB();

    const { id } = params;
    const body = await request.json();
    const { userDecision, userDecisionReason, savedProductId } = body;

    if (!["accepted", "rejected", "pending"].includes(userDecision)) {
      return NextResponse.json(
        {
          error: "Invalid userDecision. Must be accepted, rejected, or pending",
        },
        { status: 400 },
      );
    }

    const session = await ResearchSession.findByIdAndUpdate(
      id,
      {
        userDecision,
        userDecisionReason,
        savedProductId,
      },
      { new: true },
    ).lean();

    if (!session) {
      return NextResponse.json(
        { error: "Research session not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      session: {
        _id: session._id,
        userDecision: session.userDecision,
        userDecisionReason: session.userDecisionReason,
        savedProductId: session.savedProductId,
      },
    });
  } catch (error) {
    console.error("[API Research ID PATCH] Error:", error);
    return NextResponse.json(
      { error: "Failed to update research session" },
      { status: 500 },
    );
  }
}
