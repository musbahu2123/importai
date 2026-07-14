import { RawListing } from "@/types";
import { Marketplace } from "@/types/marketplace";
import { PipelineResult, createInitialResult } from "./PipelineResult";
import { normalizeStage } from "./stages/normalizer";
import { fingerprintStage } from "./stages/fingerprint";
import { matcherStage } from "./stages/matcher";
import { evidenceStage } from "./stages/evidence";
import { scorerStage, DEFAULT_WEIGHTS } from "./stages/scorer";
import { explainerStage } from "./stages/explainer";
import Listing from "@/models/Listing";
import Product from "@/models/Product";
import connectDB from "@/lib/db";

export interface PipelineOptions {
  weights?: { [key: string]: number };
  saveToDatabase?: boolean;
}

export async function runPipeline(
  rawListing: RawListing,
  options: PipelineOptions = {},
): Promise<PipelineResult> {
  const { weights = DEFAULT_WEIGHTS, saveToDatabase = true } = options;

  let result = createInitialResult(rawListing);

  result = await normalizeStage(result);
  if (result.errors.some((e) => e.stage === "normalize")) {
    console.error("[Pipeline] Normalization failed", result.errors);
    return result;
  }

  result = await fingerprintStage(result);
  if (result.errors.some((e) => e.stage === "fingerprint")) {
    console.error("[Pipeline] Fingerprint failed", result.errors);
    return result;
  }

  if (saveToDatabase) {
    await connectDB();
    result = await matcherStage(result);
  }

  result = await evidenceStage(result);
  result = await scorerStage(result, weights);
  result = await explainerStage(result);

  if (saveToDatabase) {
    await savePipelineResult(result);
  }

  return result;
}

async function savePipelineResult(result: PipelineResult): Promise<void> {
  try {
    await connectDB();

    // Save listing (append-only snapshot)
    const listing = await Listing.create({
      ...result.rawListing,
      productId: result.matchedProductId || undefined,
      isLatestSnapshot: true,
    });

    // BUG FIX: Demote previous snapshot ALWAYS (not just when matched)
    await Listing.updateMany(
      {
        platform: result.rawListing.platform,
        platformListingId: result.rawListing.platformListingId,
        _id: { $ne: listing._id },
      },
      { isLatestSnapshot: false },
    );

    // Update or create product
    if (result.isNewProduct && result.fingerprint && result.normalizedListing) {
      const product = await Product.create({
        title: result.normalizedListing.title,
        slug: generateSlug(result.normalizedListing.title),
        category: result.fingerprint.category,
        fingerprint: result.fingerprint,
        listings: [
          {
            listingId: listing._id.toString(),
            platform: result.rawListing.platform,
            isPrimary: true,
          },
        ],
        currentFacts: {
          bestPrice: result.normalizedListing.priceNgn,
          bestPriceCurrency: "NGN",
          bestPriceSource: result.rawListing.platform,
          weightGrams: result.normalizedListing.weightGrams,
          topSupplier: result.normalizedListing.sellerName,
          totalSales: result.normalizedListing.sales,
        },
        status: "discovered",
      });

      await Listing.findByIdAndUpdate(listing._id, {
        productId: product._id.toString(),
      });

      result.matchedProductId = product._id.toString();
    } else if (result.matchedProductId && result.normalizedListing) {
      await Product.findByIdAndUpdate(result.matchedProductId, {
        $push: {
          listings: {
            listingId: listing._id.toString(),
            platform: result.rawListing.platform,
            isPrimary: false,
          },
        },
        $set: {
          "currentFacts.bestPrice": result.normalizedListing.priceNgn,
          "currentFacts.bestPriceCurrency": "NGN",
          "currentFacts.bestPriceSource": result.rawListing.platform,
          "currentFacts.weightGrams": result.normalizedListing.weightGrams,
          "currentFacts.topSupplier": result.normalizedListing.sellerName,
          "currentFacts.totalSales": result.normalizedListing.sales,
          updatedAt: new Date(),
        },
      });
    }

    console.log(
      `[Pipeline] Saved listing ${listing._id}, product ${result.matchedProductId}`,
    );
  } catch (error) {
    console.error("[Pipeline] Save failed:", error);
    result.errors.push({
      stage: "save",
      message: error instanceof Error ? error.message : "Database save failed",
    });
  }
}

function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .substring(0, 60);
}

export async function pipelineFromURL(
  url: string,
  platform: Marketplace,
  options?: PipelineOptions,
): Promise<PipelineResult> {
  throw new Error("pipelineFromURL requires connector implementation");
}
