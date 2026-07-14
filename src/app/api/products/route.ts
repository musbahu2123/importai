import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Product from "@/models/Product";
import Listing from "@/models/Listing";
import ResearchSession from "@/models/ResearchSession";
import { emitProductEvent } from "@/lib/events/emitter";

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const category = searchParams.get("category");
    const search = searchParams.get("search");
    const minScore = searchParams.get("minScore");
    const verdict = searchParams.get("verdict");
    const limit = parseInt(searchParams.get("limit") || "20");
    const page = parseInt(searchParams.get("page") || "1");

    const query: any = {};

    if (status) query.status = status;
    if (category) query.category = category;
    if (minScore) {
      // Products with research sessions having score >= minScore
      const sessions = await ResearchSession.find({
        "analysis.overallScore": { $gte: parseInt(minScore) },
      }).distinct("listingIds");

      query._id = { $in: sessions };
    }

    // Text search on title
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { "fingerprint.normalizedTitle": { $regex: search, $options: "i" } },
      ];
    }

    // Verdict filter (requires joining with research sessions)
    let productIds: string[] | null = null;
    if (verdict) {
      const sessions = await ResearchSession.find({
        "recommendation.verdict": verdict,
      }).distinct("savedProductId");

      productIds = sessions.filter(Boolean) as string[];
      if (productIds.length > 0) {
        query._id = { $in: productIds };
      } else {
        // No products match this verdict
        return NextResponse.json({
          success: true,
          products: [],
          pagination: { page, limit, total: 0, pages: 0 },
        });
      }
    }

    const products = await Product.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    // Enrich with latest listing data
    const enrichedProducts = await Promise.all(
      products.map(async (product) => {
        const listings = await Listing.find({
          productId: product._id.toString(),
          isLatestSnapshot: true,
        })
          .sort({ scrapedAt: -1 })
          .limit(3)
          .lean();

        // Get latest research session
        const latestSession = await ResearchSession.findOne({
          savedProductId: product._id.toString(),
        })
          .sort({ createdAt: -1 })
          .lean();

        return {
          id: product._id,
          title: product.title,
          slug: product.slug,
          category: product.category,
          status: product.status,
          fingerprint: product.fingerprint,
          currentFacts: product.currentFacts,
          listings: listings.map((l) => ({
            id: l._id,
            platform: l.platform,
            price: l.price?.value,
            currency: l.currency?.value,
            sellerName: l.sellerName?.value,
            url: l.url,
            scrapedAt: l.scrapedAt,
          })),
          latestResearch: latestSession
            ? {
                id: latestSession._id,
                overallScore: latestSession.analysis?.[0]?.overallScore,
                verdict: latestSession.recommendation?.[0]?.verdict,
                confidence: latestSession.recommendation?.[0]?.confidence,
                reasoning: latestSession.recommendation?.[0]?.reasoning,
              }
            : null,
          createdAt: product.createdAt,
        };
      }),
    );

    const total = await Product.countDocuments(query);

    return NextResponse.json({
      success: true,
      products: enrichedProducts,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("[API Products GET] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch products" },
      { status: 500 },
    );
  }
}

// POST: Create product manually or from research session
export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();
    const { researchSessionId, title, category, fingerprint, listings } = body;

    // Mode 1: Create from research session
    if (researchSessionId) {
      const session = await ResearchSession.findById(researchSessionId).lean();

      if (!session) {
        return NextResponse.json(
          { error: "Research session not found" },
          { status: 404 },
        );
      }

      if (session.userDecision !== "accepted") {
        return NextResponse.json(
          { error: "Research session not accepted by user" },
          { status: 400 },
        );
      }

      // Get the recommended product data
      const topRecommendation = session.recommendation?.[0];
      if (!topRecommendation) {
        return NextResponse.json(
          { error: "No recommendation found in session" },
          { status: 400 },
        );
      }

      // Find the listing
      const listing = await Listing.findOne({
        platformListingId: topRecommendation.listingId,
        isLatestSnapshot: true,
      }).lean();

      if (!listing) {
        return NextResponse.json(
          { error: "Listing not found" },
          { status: 404 },
        );
      }

      // Create product
      const product = await Product.create({
        title: listing.title?.value || "Unknown Product",
        slug: generateSlug(listing.title?.value || "unknown"),
        category: session.query.category || "general",
        fingerprint: {
          normalizedTitle: (listing.title?.value || "").toLowerCase(),
          titleWords: (listing.title?.value || "").toLowerCase().split(/\s+/),
          category: session.query.category || "general",
          weightGrams: listing.weightGrams?.value,
          priceRange: determinePriceRange(listing.price?.value || 0),
        },
        listings: [
          {
            listingId: listing._id.toString(),
            platform: listing.platform,
            isPrimary: true,
          },
        ],
        currentFacts: {
          bestPrice: listing.price?.value || 0,
          bestPriceCurrency: listing.currency?.value || "CNY",
          bestPriceSource: listing.platform,
          weightGrams: listing.weightGrams?.value,
          topSupplier: listing.sellerName?.value || "Unknown",
          totalSales: listing.sales?.value,
        },
        status: "saved",
      });

      // Update listing with productId
      await Listing.findByIdAndUpdate(listing._id, {
        productId: product._id.toString(),
      });

      // Update research session
      await ResearchSession.findByIdAndUpdate(researchSessionId, {
        savedProductId: product._id.toString(),
      });

      // Emit event
      await emitProductEvent(
        product._id.toString(),
        "PRODUCT_SAVED",
        { researchSessionId, listingId: listing._id },
        "user_action",
      );

      return NextResponse.json({
        success: true,
        product: {
          id: product._id,
          title: product.title,
          slug: product.slug,
          status: product.status,
        },
        message: "Product created from research session",
      });
    }

    // Mode 2: Manual creation
    if (!title || !category) {
      return NextResponse.json(
        { error: "title and category required for manual creation" },
        { status: 400 },
      );
    }

    const product = await Product.create({
      title,
      slug: generateSlug(title),
      category,
      fingerprint: fingerprint || {
        normalizedTitle: title.toLowerCase(),
        titleWords: title.toLowerCase().split(/\s+/),
        category,
        priceRange: "unknown",
      },
      listings: listings || [],
      currentFacts: {
        bestPrice: 0,
        bestPriceCurrency: "NGN",
        bestPriceSource: "manual",
        topSupplier: "Unknown",
      },
      status: "discovered",
    });

    await emitProductEvent(
      product._id.toString(),
      "PRODUCT_DISCOVERED",
      { method: "manual" },
      "user_action",
    );

    return NextResponse.json({
      success: true,
      product: {
        id: product._id,
        title: product.title,
        slug: product.slug,
        status: product.status,
      },
    });
  } catch (error) {
    console.error("[API Products POST] Error:", error);
    return NextResponse.json(
      { error: "Failed to create product" },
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

function determinePriceRange(price: number): string {
  if (price < 10) return "under-10";
  if (price < 50) return "10-50";
  if (price < 100) return "50-100";
  if (price < 500) return "100-500";
  return "500-plus";
}
