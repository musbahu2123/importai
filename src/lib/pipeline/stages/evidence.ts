import { PipelineResult, addStageTiming, addError } from "../PipelineResult";
import { ProductEvidence } from "@/types";

export async function evidenceStage(
  result: PipelineResult,
): Promise<PipelineResult> {
  const startTime = Date.now();

  try {
    if (!result.normalizedListing) {
      throw new Error("Normalizer must run before evidence stage");
    }

    const nl = result.normalizedListing;

    const evidence: ProductEvidence = {
      listingId: nl.platformListingId, // Will be replaced with actual Listing._id after save
      facts: {
        price: nl.priceNgn,
        currency: "NGN",
        weight: nl.weightGrams,
        supplierYears: nl.sellerYears,
        sales: nl.sales,
        reviews: nl.reviews,
        // adCount will be added by Facebook Ads connector later
      },
    };

    result.evidence = evidence;
    addStageTiming(result, "evidence", startTime);
  } catch (error) {
    addError(
      result,
      "evidence",
      error instanceof Error ? error.message : "Unknown error",
    );
  }

  return result;
}
