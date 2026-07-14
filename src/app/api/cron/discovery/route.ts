import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import ResearchSession from "@/models/ResearchSession";
import ResearchTemplate from "@/models/ResearchTemplate";
import { runPipeline } from "@/lib/pipeline";
import { DEFAULT_WEIGHTS } from "@/lib/pipeline/stages/scorer";
import { emitProductEvent } from "@/lib/events/emitter";
import { getConnector, isConnectorAvailable } from "@/lib/connectors/registry";
import { Marketplace } from "@/types/marketplace";

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const results = {
      templatesRun: 0,
      productsFound: 0,
      buyRecommendations: 0,
      errors: [] as string[],
    };

    const templates = await ResearchTemplate.find({
      autoRun: true,
      isActive: true,
    }).lean();

    for (const template of templates) {
      try {
        const session = await runDiscoveryForTemplate(template);
        results.templatesRun++;
        results.productsFound += session.productsFound;
        results.buyRecommendations += session.buyCount;
      } catch (error) {
        const msg = `Template ${template.name} failed: ${error instanceof Error ? error.message : "Unknown"}`;
        console.error(msg);
        results.errors.push(msg);
      }
    }

    const trendingKeywords = [
      "car phone holder",
      "kitchen gadget",
      "beauty tool",
      "home organizer",
      "smart accessory",
    ];

    for (const keyword of trendingKeywords) {
      try {
        const session = await runDiscovery(keyword, [
          Marketplace.ONE_SIX_EIGHT_EIGHT,
          Marketplace.PINDUODUO,
        ]);
        results.productsFound += session.productsFound;
        results.buyRecommendations += session.buyCount;
      } catch (error) {
        const msg = `Discovery "${keyword}" failed: ${error instanceof Error ? error.message : "Unknown"}`;
        console.error(msg);
        results.errors.push(msg);
      }
    }

    try {
      const alerts = await checkPriceDrops();
      results.errors.push(...alerts.errors);
    } catch (error) {
      results.errors.push(
        `Price drop check failed: ${error instanceof Error ? error.message : "Unknown"}`,
      );
    }

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      results,
      message: `Discovery complete. ${results.templatesRun} templates, ${results.productsFound} products, ${results.buyRecommendations} BUY recommendations.`,
    });
  } catch (error) {
    console.error("[Cron Discovery] Error:", error);
    return NextResponse.json(
      {
        error: "Discovery failed",
        details: error instanceof Error ? error.message : "Unknown",
      },
      { status: 500 },
    );
  }
}

async function runDiscoveryForTemplate(
  template: any,
): Promise<{ productsFound: number; buyCount: number }> {
  const { query, weights } = template;

  const session = await ResearchSession.create({
    query: {
      keyword: query.keyword,
      category: query.category,
      maxPrice: query.maxPrice,
      maxWeightGrams: query.maxWeightGrams,
      platforms: query.platforms,
      templateId: template._id.toString(),
    },
    status: "running",
    scoringWeights: weights || DEFAULT_WEIGHTS,
    promptVersion: "v1.0",
  });

  return await executeDiscovery(
    session._id.toString(),
    query,
    weights || DEFAULT_WEIGHTS,
  );
}

async function runDiscovery(
  keyword: string,
  platforms: Marketplace[],
): Promise<{ productsFound: number; buyCount: number }> {
  const session = await ResearchSession.create({
    query: { keyword, platforms },
    status: "running",
    scoringWeights: DEFAULT_WEIGHTS,
    promptVersion: "v1.0",
  });

  return await executeDiscovery(
    session._id.toString(),
    { keyword, platforms },
    DEFAULT_WEIGHTS,
  );
}

async function executeDiscovery(
  sessionId: string,
  query: any,
  weights: any,
): Promise<{ productsFound: number; buyCount: number }> {
  let productsFound = 0;
  let buyCount = 0;
  const listingIds: string[] = [];
  const evidence: any[] = [];
  const analysis: any[] = [];
  const recommendations: any[] = [];

  for (const platform of query.platforms) {
    if (!isConnectorAvailable(platform as Marketplace)) continue;

    try {
      const connector = getConnector(platform as Marketplace);
      const listings = await connector.search({
        keyword: query.keyword,
        limit: 15,
      });

      for (const listing of listings) {
        try {
          if (query.maxPrice && listing.price.value * 210 > query.maxPrice)
            continue;
          if (
            query.maxWeightGrams &&
            listing.weightGrams?.value > query.maxWeightGrams
          )
            continue;

          const result = await runPipeline(listing, {
            weights,
            saveToDatabase: true,
          });

          if (result.matchedProductId) {
            listingIds.push(result.matchedProductId);
          }

          if (result.evidence) evidence.push(result.evidence);
          if (result.scores && result.overallScore !== undefined) {
            analysis.push({
              listingId: listing.platformListingId,
              scores: result.scores,
              overallScore: result.overallScore,
            });
          }
          if (result.recommendation) {
            recommendations.push({
              listingId: listing.platformListingId,
              ...result.recommendation,
            });
            if (result.recommendation.verdict === "BUY") buyCount++;
          }

          productsFound++;
        } catch (error) {
          console.error(`[Discovery] Pipeline failed for listing:`, error);
        }
      }
    } catch (error) {
      console.error(`[Discovery] Platform ${platform} failed:`, error);
    }
  }

  recommendations.sort((a, b) => b.overallScore - a.overallScore);

  await ResearchSession.findByIdAndUpdate(sessionId, {
    status: "completed",
    completedAt: new Date(),
    listingIds,
    evidence,
    analysis,
    recommendation: recommendations.slice(0, 10),
  });

  return { productsFound, buyCount };
}

async function checkPriceDrops(): Promise<{ errors: string[] }> {
  const errors: string[] = [];

  try {
    const Product = (await import("@/models/Product")).default;
    const Listing = (await import("@/models/Listing")).default;

    const savedProducts = await Product.find({
      status: "saved",
    }).lean();

    for (const product of savedProducts) {
      const latestListing = await Listing.findOne({
        productId: product._id.toString(),
        isLatestSnapshot: true,
      }).lean();

      if (!latestListing) continue;

      const currentPrice = latestListing.price?.value || 0;
      const previousBest = product.currentFacts?.bestPrice || 0;

      if (previousBest > 0 && currentPrice < previousBest * 0.9) {
        const dropPercent = Math.round(
          ((previousBest - currentPrice) / previousBest) * 100,
        );

        await emitProductEvent(
          product._id.toString(),
          "PRODUCT_PRICE_DROPPED",
          {
            previousPrice: previousBest,
            newPrice: currentPrice,
            dropPercent,
            listingId: latestListing._id,
          },
          "cron",
        );

        console.log(
          `[Discovery] Price drop detected: ${product.title} dropped ${dropPercent}%`,
        );
      }
    }
  } catch (error) {
    errors.push(
      `Price drop check error: ${error instanceof Error ? error.message : "Unknown"}`,
    );
  }

  return { errors };
}
