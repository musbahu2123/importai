import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import ResearchSession from "@/models/ResearchSession";
import { runPipeline } from "@/lib/pipeline";
import { getConnector, isConnectorAvailable } from "@/lib/connectors/registry";
import { Marketplace } from "@/types/marketplace";
import { DEFAULT_WEIGHTS } from "@/lib/pipeline/stages/scorer";

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();
    const {
      keyword,
      category,
      maxPrice,
      maxWeightGrams,
      platforms = [Marketplace.ONE_SIX_EIGHT_EIGHT, Marketplace.PINDUODUO],
      templateId,
    } = body;

    if (!keyword || typeof keyword !== "string") {
      return NextResponse.json(
        { error: "Keyword is required" },
        { status: 400 },
      );
    }

    // Validate platforms against registry
    const validPlatforms = platforms.filter((p: string) => {
      const isValid = isConnectorAvailable(p as Marketplace);
      if (!isValid) {
        console.warn(`[API Research] Unsupported platform: ${p}`);
      }
      return isValid;
    });

    if (validPlatforms.length === 0) {
      return NextResponse.json(
        { error: "No valid platforms provided" },
        { status: 400 },
      );
    }

    const session = await ResearchSession.create({
      query: {
        keyword,
        category,
        maxPrice,
        maxWeightGrams,
        platforms: validPlatforms,
        templateId,
      },
      status: "running",
      scoringWeights: DEFAULT_WEIGHTS,
    });

    runResearchAsync(
      session._id.toString(),
      keyword,
      validPlatforms,
      maxPrice,
      maxWeightGrams,
    );

    return NextResponse.json({
      success: true,
      sessionId: session._id,
      status: "running",
      message: "Research started. Check back for results.",
    });
  } catch (error) {
    console.error("[API Research POST] Error:", error);
    return NextResponse.json(
      { error: "Failed to start research" },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const limit = parseInt(searchParams.get("limit") || "20");
    const page = parseInt(searchParams.get("page") || "1");

    const query: any = {};
    if (status) query.status = status;

    const sessions = await ResearchSession.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    const total = await ResearchSession.countDocuments(query);

    return NextResponse.json({
      success: true,
      sessions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("[API Research GET] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch research sessions" },
      { status: 500 },
    );
  }
}

async function runResearchAsync(
  sessionId: string,
  keyword: string,
  platforms: string[],
  maxPrice?: number,
  maxWeightGrams?: number,
): Promise<void> {
  const startTime = Date.now();

  try {
    const results: any[] = [];
    const listingIds: string[] = [];
    const evidence: any[] = [];
    const analysis: any[] = [];
    const recommendations: any[] = [];

    for (const platform of platforms) {
      try {
        const marketplace = platform as Marketplace;
        const connector = getConnector(marketplace);
        const listings = await connector.search({
          keyword,
          limit: 10,
        });

        for (const rawListing of listings) {
          try {
            if (maxPrice && rawListing.price.value * 210 > maxPrice) continue;
            if (
              maxWeightGrams &&
              rawListing.weightGrams?.value > maxWeightGrams
            )
              continue;

            const pipelineResult = await runPipeline(rawListing, {
              weights: DEFAULT_WEIGHTS,
              saveToDatabase: true,
            });

            if (pipelineResult.matchedProductId) {
              listingIds.push(pipelineResult.matchedProductId);
            }

            if (pipelineResult.evidence) {
              evidence.push(pipelineResult.evidence);
            }

            if (
              pipelineResult.scores &&
              pipelineResult.overallScore !== undefined
            ) {
              analysis.push({
                listingId: rawListing.platformListingId,
                scores: pipelineResult.scores,
                overallScore: pipelineResult.overallScore,
              });
            }

            if (pipelineResult.recommendation) {
              recommendations.push({
                listingId: rawListing.platformListingId,
                ...pipelineResult.recommendation,
              });
            }

            results.push(pipelineResult);
          } catch (pipelineError) {
            console.error(
              `[Research Async] Pipeline failed for listing:`,
              pipelineError,
            );
          }
        }
      } catch (platformError) {
        console.error(
          `[Research Async] Platform ${platform} failed:`,
          platformError,
        );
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

    console.log(
      `[Research Async] Completed session ${sessionId} in ${Date.now() - startTime}ms`,
    );
  } catch (error) {
    console.error(`[Research Async] Session ${sessionId} failed:`, error);

    await ResearchSession.findByIdAndUpdate(sessionId, {
      status: "failed",
      completedAt: new Date(),
    });
  }
}
