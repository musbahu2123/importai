import { RawListing, NormalizedListing, ConfidenceField } from "@/types";
import { Marketplace } from "@/types/marketplace";
import { PipelineResult, addStageTiming, addError } from "../PipelineResult";

// Local fallback cache (used if exchange service fails)
let exchangeRates: { [key: string]: number } = {
  "CNY-NGN": 210,
  "USD-NGN": 1400,
};

export function updateExchangeRate(
  from: string,
  to: string,
  rate: number,
): void {
  exchangeRates[`${from}-${to}`] = rate;
}

export function getExchangeRate(from: string, to: string): number {
  return exchangeRates[`${from}-${to}`] || 1;
}

function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeWeight(
  weightGrams: ConfidenceField<number> | undefined,
): number | undefined {
  if (!weightGrams) return undefined;
  const rounded = Math.round(weightGrams.value / 50) * 50;
  return rounded;
}

function normalizeDimensions(
  dims: ConfidenceField<{ l: number; w: number; h: number }> | undefined,
): { l: number; w: number; h: number } | undefined {
  if (!dims) return undefined;
  return {
    l: Math.round(dims.value.l),
    w: Math.round(dims.value.w),
    h: Math.round(dims.value.h),
  };
}

async function convertToNgn(price: number, currency: string): Promise<number> {
  if (currency === "NGN") return price;

  try {
    const { getExchangeRate: getServiceRate } =
      await import("@/lib/pricing/exchange");
    const rate = await getServiceRate(currency, "NGN");
    return Math.round(price * rate);
  } catch {
    const rate = getExchangeRate(currency, "NGN");
    return Math.round(price * rate);
  }
}

function determinePriceRange(priceNgn: number): string {
  if (priceNgn < 2100) return "under-10";
  if (priceNgn < 10500) return "10-50";
  if (priceNgn < 21000) return "50-100";
  if (priceNgn < 105000) return "100-500";
  return "500-plus";
}

export async function normalizeStage(
  result: PipelineResult,
): Promise<PipelineResult> {
  const startTime = Date.now();

  try {
    const raw = result.rawListing;

    const priceNgn = await convertToNgn(raw.price.value, raw.currency.value);

    const normalized: NormalizedListing = {
      platform: raw.platform,
      platformListingId: raw.platformListingId,
      url: raw.url,
      title: normalizeTitle(raw.title.value),
      priceNgn,
      originalPrice: raw.price.value,
      originalCurrency: raw.currency.value,
      images: raw.images.value,
      weightGrams: normalizeWeight(raw.weightGrams),
      dimensions: normalizeDimensions(raw.dimensions),
      moq: raw.moq?.value,
      sales: raw.sales?.value,
      reviews: raw.reviews?.value,
      reviewScore: raw.reviewScore?.value,
      inStock: raw.inStock?.value ?? true,
      sellerName: raw.sellerName.value,
      sellerId: raw.sellerId,
      sellerRating: raw.sellerRating?.value,
      sellerYears: raw.sellerYears?.value,
      sellerOrders: raw.sellerOrders?.value,
      scrapedAt: raw.scrapedAt,
    };

    result.normalizedListing = normalized;
    addStageTiming(result, "normalize", startTime);
  } catch (error) {
    addError(
      result,
      "normalize",
      error instanceof Error ? error.message : "Unknown error",
    );
  }

  return result;
}
