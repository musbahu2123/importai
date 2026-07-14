import ShippingCompany from "@/models/ShippingCompany";
import { IShippingCompany } from "@/types";

export interface ShippingQuote {
  companyId: string;
  companyName: string;
  method: "air" | "sea";
  cost: number;
  currency: string;
  deliveryDays: number;
  minWeightKg?: number;
  includesClearing: boolean;
  includesInsurance: boolean;
  notes: string;
  isRecommended: boolean;
  recommendationReason?: string;
}

export interface ShippingQuoteRequest {
  weightKg: number;
  dimensions?: { l: number; w: number; h: number };
  value: number; // product value for insurance
  urgency: "standard" | "express";
  productCategory?: string;
}

// Calculate volumetric weight (air freight uses whichever is higher)
function calculateVolumetricWeight(dimensions: {
  l: number;
  w: number;
  h: number;
}): number {
  // Standard volumetric formula: (L x W x H) / 5000 for air
  const volumetricKg = (dimensions.l * dimensions.w * dimensions.h) / 5000;
  return Math.ceil(volumetricKg * 10) / 10; // Round to 1 decimal
}

function getChargeableWeight(
  actualWeightKg: number,
  dimensions?: { l: number; w: number; h: number },
): number {
  if (!dimensions) return actualWeightKg;

  const volumetric = calculateVolumetricWeight(dimensions);
  return Math.max(actualWeightKg, volumetric);
}

export async function getShippingQuotes(
  request: ShippingQuoteRequest,
): Promise<ShippingQuote[]> {
  const { weightKg, dimensions, value, urgency } = request;

  const companies = await ShippingCompany.find({ isActive: true }).lean();
  const quotes: ShippingQuote[] = [];

  const chargeableWeight = getChargeableWeight(weightKg, dimensions);

  for (const company of companies) {
    // Air freight quote
    if (company.rates?.air?.pricePerKg) {
      const airRate = company.rates.air;
      const airCost = Math.round(chargeableWeight * airRate.pricePerKg);

      // Check minimum weight
      const meetsMinWeight =
        !airRate.minWeightKg || chargeableWeight >= airRate.minWeightKg;

      if (meetsMinWeight) {
        quotes.push({
          companyId: company._id.toString(),
          companyName: company.name,
          method: "air",
          cost: airCost,
          currency: "USD",
          deliveryDays: airRate.deliveryDays || 10,
          minWeightKg: airRate.minWeightKg,
          includesClearing: company.services.customsClearing,
          includesInsurance: false, // Most don't include by default
          notes: airRate.notes || "",
          isRecommended: false, // Set later
        });
      }
    }

    // Sea freight quote (only for larger shipments)
    if (company.rates?.sea?.pricePerCbm && chargeableWeight >= 50) {
      const seaRate = company.rates.sea;
      // Rough conversion: 1 CBM ≈ 300kg for calculation
      const cbm = Math.ceil((chargeableWeight / 300) * 10) / 10;
      const seaCost = Math.round(cbm * seaRate.pricePerCbm);

      quotes.push({
        companyId: company._id.toString(),
        companyName: company.name,
        method: "sea",
        cost: seaCost,
        currency: "USD",
        deliveryDays: seaRate.deliveryDays || 45,
        includesClearing: company.services.customsClearing,
        includesInsurance: false,
        notes: seaRate.notes || "",
        isRecommended: false,
      });
    }
  }

  // Mark cheapest and fastest as recommended
  if (quotes.length > 0) {
    const cheapest = quotes.reduce((min, q) => (q.cost < min.cost ? q : min));
    const fastest = quotes.reduce((min, q) =>
      q.deliveryDays < min.deliveryDays ? q : min,
    );

    cheapest.isRecommended = true;
    cheapest.recommendationReason = "Cheapest option";

    if (fastest.companyId !== cheapest.companyId) {
      fastest.isRecommended = true;
      fastest.recommendationReason = "Fastest delivery";
    }
  }

  // Sort by cost
  return quotes.sort((a, b) => a.cost - b.cost);
}

export async function getBestShippingOption(
  request: ShippingQuoteRequest,
  preference: "cheapest" | "fastest" | "balanced" = "balanced",
): Promise<ShippingQuote | null> {
  const quotes = await getShippingQuotes(request);

  if (quotes.length === 0) return null;

  switch (preference) {
    case "cheapest":
      return quotes[0];

    case "fastest":
      return quotes.reduce((fastest, q) =>
        q.deliveryDays < fastest.deliveryDays ? q : fastest,
      );

    case "balanced":
    default:
      // Score: 60% cost, 40% speed
      const maxCost = Math.max(...quotes.map((q) => q.cost));
      const maxDays = Math.max(...quotes.map((q) => q.deliveryDays));

      const scored = quotes.map((q) => ({
        ...q,
        score:
          (1 - q.cost / maxCost) * 0.6 + (1 - q.deliveryDays / maxDays) * 0.4,
      }));

      return scored.reduce((best, q) => (q.score > best.score ? q : best));
  }
}

// Convert shipping cost to NGN
export async function convertShippingCost(
  quote: ShippingQuote,
): Promise<number> {
  const { getExchangeRate } = await import("./exchange");
  const rate = await getExchangeRate(quote.currency, "NGN");
  return Math.round(quote.cost * rate);
}
