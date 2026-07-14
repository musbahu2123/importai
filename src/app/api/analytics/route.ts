import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Product from "@/models/Product";
import ProcurementOrder from "@/models/ProcurementOrder";
import ResearchSession from "@/models/ResearchSession";
import Listing from "@/models/Listing";
import { getExchangeRate } from "@/lib/pricing/exchange";

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const period = searchParams.get("period") || "30d"; // 7d, 30d, 90d, all

    const dateFilter = getDateFilter(period);

    // === Product Stats ===
    const totalProducts = await Product.countDocuments();
    const productsByStatus = await Product.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);

    const savedProducts = await Product.countDocuments({ status: "saved" });
    const sellingProducts = await Product.countDocuments({ status: "selling" });
    const orderedProducts = await Product.countDocuments({ status: "ordered" });

    // === Research Stats ===
    const totalResearchSessions =
      await ResearchSession.countDocuments(dateFilter);
    const completedSessions = await ResearchSession.countDocuments({
      ...dateFilter,
      status: "completed",
    });

    const verdictStats = await ResearchSession.aggregate([
      { $match: dateFilter },
      { $unwind: "$recommendation" },
      { $group: { _id: "$recommendation.verdict", count: { $sum: 1 } } },
    ]);

    const avgScore = await ResearchSession.aggregate([
      { $match: { ...dateFilter, status: "completed" } } as any,
      { $unwind: "$analysis" },
      { $group: { _id: null, avgScore: { $avg: "$analysis.overallScore" } } },
    ]);

    // === Procurement Stats ===
    const totalOrders = await ProcurementOrder.countDocuments(dateFilter);
    const ordersByStatus = await ProcurementOrder.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          totalQuantity: { $sum: "$quantity" },
        },
      },
    ]);

    const arrivedOrders = await ProcurementOrder.countDocuments({
      ...dateFilter,
      status: "arrived",
    });

    // Calculate total investment
    const investmentAgg = await ProcurementOrder.aggregate([
      { $match: { ...dateFilter, quoteBreakdown: { $exists: true } } },
      {
        $group: {
          _id: null,
          totalInvested: { $sum: "$quoteBreakdown.total" },
          totalProductCost: { $sum: "$quoteBreakdown.productCost" },
          totalShipping: { $sum: "$quoteBreakdown.shippingEstimate" },
        },
      },
    ]);

    // === Listing / Market Stats ===
    const totalListings = await Listing.countDocuments();
    const listingsByPlatform = await Listing.aggregate([
      { $group: { _id: "$platform", count: { $sum: 1 } } },
    ]);

    const recentListings = await Listing.countDocuments({
      scrapedAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
    });

    // === Price Trends ===
    const priceTrends = await getPriceTrends();

    // === Top Performing Products ===
    const topProducts = await Product.find({ status: "selling" })
      .sort({ "currentFacts.totalSales": -1 })
      .limit(5)
      .lean();

    // === Knowledge Base Stats ===
    const KnowledgeBase = (await import("@/models/KnowledgeBase")).default;
    const totalLessons = await KnowledgeBase.countDocuments();
    const lessonsByType = await KnowledgeBase.aggregate([
      { $group: { _id: "$type", count: { $sum: 1 } } },
    ]);

    return NextResponse.json({
      success: true,
      period,
      generatedAt: new Date().toISOString(),

      overview: {
        totalProducts,
        savedProducts,
        sellingProducts,
        orderedProducts,
        totalResearchSessions,
        completedSessions,
        totalOrders,
        arrivedOrders,
        totalListings,
        totalLessons,
      },

      products: {
        byStatus: productsByStatus.reduce((acc: any, s: any) => {
          acc[s._id] = s.count;
          return acc;
        }, {}),
      },

      research: {
        sessionsCompleted: completedSessions,
        sessionsFailed: await ResearchSession.countDocuments({
          ...dateFilter,
          status: "failed",
        }),
        avgOverallScore: Math.round(avgScore[0]?.avgScore || 0),
        verdicts: verdictStats.reduce((acc: any, v: any) => {
          acc[v._id] = v.count;
          return acc;
        }, {}),
      },

      procurement: {
        ordersByStatus: ordersByStatus.reduce((acc: any, o: any) => {
          acc[o._id] = { count: o.count, totalQuantity: o.totalQuantity };
          return acc;
        }, {}),
        totalInvested: investmentAgg[0]?.totalInvested || 0,
        totalProductCost: investmentAgg[0]?.totalProductCost || 0,
        totalShippingEstimate: investmentAgg[0]?.totalShipping || 0,
      },

      market: {
        listingsByPlatform: listingsByPlatform.reduce((acc: any, p: any) => {
          acc[p._id] = p.count;
          return acc;
        }, {}),
        recentListingsLast7Days: recentListings,
        priceTrends,
      },

      topProducts: topProducts.map((p) => ({
        id: p._id,
        title: p.title,
        status: p.status,
        currentPrice: p.currentFacts?.bestPrice,
        supplier: p.currentFacts?.topSupplier,
      })),

      knowledge: {
        lessonsByType: lessonsByType.reduce((acc: any, l: any) => {
          acc[l._id] = l.count;
          return acc;
        }, {}),
      },
    });
  } catch (error) {
    console.error("[API Analytics] Error:", error);
    return NextResponse.json(
      { error: "Failed to generate analytics" },
      { status: 500 },
    );
  }
}

function getDateFilter(period: string): any {
  const now = new Date();

  switch (period) {
    case "7d":
      return {
        createdAt: { $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) },
      };
    case "30d":
      return {
        createdAt: { $gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) },
      };
    case "90d":
      return {
        createdAt: { $gte: new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000) },
      };
    case "all":
    default:
      return {};
  }
}

async function getPriceTrends(): Promise<any[]> {
  try {
    // Get products with multiple listing snapshots
    const products = await Product.find().limit(10).lean();

    const trends = [];

    for (const product of products) {
      const snapshots = await Listing.find({
        productId: product._id.toString(),
      })
        .sort({ scrapedAt: 1 })
        .limit(5)
        .select("price.value scrapedAt")
        .lean();

      if (snapshots.length >= 2) {
        const first = snapshots[0].price?.value || 0;
        const last = snapshots[snapshots.length - 1].price?.value || 0;
        const change = first > 0 ? ((last - first) / first) * 100 : 0;

        trends.push({
          productId: product._id,
          title: product.title,
          firstPrice: first,
          lastPrice: last,
          changePercent: Math.round(change * 100) / 100,
          snapshotCount: snapshots.length,
        });
      }
    }

    return trends.sort(
      (a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent),
    );
  } catch (error) {
    console.error("[Analytics] Price trends error:", error);
    return [];
  }
}
