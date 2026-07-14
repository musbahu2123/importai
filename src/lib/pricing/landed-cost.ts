import { getExchangeRate } from "./exchange";
import { getBestShippingOption, convertShippingCost } from "./shipping";
import { ShippingQuote } from "./shipping";

export interface LandedCostInput {
  // Product
  supplierPrice: number; // in original currency
  supplierCurrency: string;
  quantity: number;

  // Physical
  weightKg: number;
  dimensions?: { l: number; w: number; h: number };

  // Shipping
  shippingMethod: "air" | "sea";
  shippingCompanyId?: string;

  // Market
  targetSellingPrice?: number; // in NGN (optional, for margin calc)
}

export interface LandedCostBreakdown {
  // Inputs
  supplierPrice: number;
  supplierCurrency: string;
  quantity: number;

  // Costs (all in NGN)
  productCost: number;
  shippingCost: number;
  clearingCost: number; // customs/duty
  localDelivery: number; // within Nigeria
  packagingCost: number;
  paystackFee: number; // 1.5% + ₦100
  adReserve: number; // estimated ad cost per unit

  // Totals
  totalLandedCost: number;
  costPerUnit: number;

  // Profit (if selling price provided)
  sellingPrice?: number;
  profitPerUnit?: number;
  totalProfit?: number;
  marginPercent?: number;
  roiPercent?: number;
  breakEvenUnits?: number;

  // Shipping details
  shippingQuote?: ShippingQuote;

  // Metadata
  exchangeRate: number;
  calculatedAt: Date;
}

// Nigeria import clearing estimate: 18-25% of product value
const CLEARING_RATE = 0.2;

// Local delivery within Nigeria
const LOCAL_DELIVERY_PER_KG = 500; // NGN per kg

// Packaging
const PACKAGING_PER_UNIT = 200; // NGN

// Paystack: 1.5% + ₦100 per transaction
function calculatePaystackFee(amount: number): number {
  return Math.round(amount * 0.015) + 100;
}

// Ad reserve: estimate based on product price
function calculateAdReserve(sellingPrice: number): number {
  // Assume 15-25% of selling price goes to ads initially
  // This decreases as you optimize
  if (sellingPrice < 5000) return Math.round(sellingPrice * 0.2);
  if (sellingPrice < 15000) return Math.round(sellingPrice * 0.18);
  return Math.round(sellingPrice * 0.15);
}

// Suggest selling price based on market norms
function suggestSellingPrice(costPerUnit: number): number {
  // Minimum 2x markup for low-cost items
  // Decreasing margin % as cost increases
  if (costPerUnit < 2000) return Math.ceil((costPerUnit * 2.5) / 100) * 100;
  if (costPerUnit < 5000) return Math.ceil((costPerUnit * 2.2) / 100) * 100;
  if (costPerUnit < 10000) return Math.ceil((costPerUnit * 2.0) / 100) * 100;
  if (costPerUnit < 20000) return Math.ceil((costPerUnit * 1.8) / 100) * 100;
  return Math.ceil((costPerUnit * 1.6) / 100) * 100;
}

export async function calculateLandedCost(
  input: LandedCostInput,
): Promise<LandedCostBreakdown> {
  const {
    supplierPrice,
    supplierCurrency,
    quantity,
    weightKg,
    dimensions,
    shippingMethod,
    shippingCompanyId,
    targetSellingPrice,
  } = input;

  // Step 1: Convert supplier price to NGN
  const exchangeRate = await getExchangeRate(supplierCurrency, "NGN");
  const productCost = Math.round(supplierPrice * quantity * exchangeRate);

  // Step 2: Get shipping quote
  const shippingQuote = await getBestShippingOption({
    weightKg: weightKg * quantity,
    dimensions: dimensions
      ? {
          l: dimensions.l * quantity, // rough estimate
          w: dimensions.w,
          h: dimensions.h,
        }
      : undefined,
    value: supplierPrice * quantity,
    urgency: shippingMethod === "air" ? "express" : "standard",
  });

  if (!shippingQuote) {
    throw new Error("No shipping quote available");
  }

  const shippingCost = await convertShippingCost(shippingQuote);

  // Step 3: Calculate clearing (customs/duty)
  const clearingCost = Math.round(productCost * CLEARING_RATE);

  // Step 4: Local delivery
  const localDelivery = Math.round(weightKg * quantity * LOCAL_DELIVERY_PER_KG);

  // Step 5: Packaging
  const packagingCost = quantity * PACKAGING_PER_UNIT;

  // Step 6: Paystack fees (on total order value)
  const totalBeforePaystack =
    productCost + shippingCost + clearingCost + localDelivery + packagingCost;

  // Step 7: Determine selling price
  const costPerUnit = Math.ceil(totalBeforePaystack / quantity);
  const suggestedSellingPrice = suggestSellingPrice(costPerUnit);
  const sellingPrice = targetSellingPrice || suggestedSellingPrice;

  // Step 8: Paystack fee (charged on selling price)
  const paystackFee = calculatePaystackFee(sellingPrice * quantity);

  // Step 9: Ad reserve
  const adReserve = calculateAdReserve(sellingPrice) * quantity;

  // Total landed cost
  const totalLandedCost = totalBeforePaystack + paystackFee + adReserve;

  // Recalculate cost per unit with all fees
  const finalCostPerUnit = Math.ceil(totalLandedCost / quantity);

  // Profit calculations
  const profitPerUnit = sellingPrice - finalCostPerUnit;
  const totalProfit = profitPerUnit * quantity;
  const marginPercent = Math.round((profitPerUnit / sellingPrice) * 100);
  const roiPercent = Math.round((totalProfit / totalLandedCost) * 100);
  const breakEvenUnits = Math.ceil(totalLandedCost / sellingPrice);

  return {
    supplierPrice,
    supplierCurrency,
    quantity,

    productCost,
    shippingCost,
    clearingCost,
    localDelivery,
    packagingCost,
    paystackFee,
    adReserve,

    totalLandedCost,
    costPerUnit: finalCostPerUnit,

    sellingPrice,
    profitPerUnit,
    totalProfit,
    marginPercent,
    roiPercent,
    breakEvenUnits,

    shippingQuote,

    exchangeRate,
    calculatedAt: new Date(),
  };
}

// Quick estimate without full shipping quote (for research phase)
export async function estimateLandedCost(
  supplierPriceNgn: number,
  weightGrams: number,
  quantity: number = 1,
): Promise<{ estimatedCost: number; estimatedMargin: number }> {
  const weightKg = weightGrams / 1000;

  // Rough shipping estimate: ₦2000-4000 per kg for air
  const shippingPerKg = 3000;
  const shippingCost = Math.round(weightKg * quantity * shippingPerKg);

  // Clearing
  const clearingCost = Math.round(supplierPriceNgn * quantity * CLEARING_RATE);

  // Other costs
  const localDelivery = Math.round(weightKg * quantity * LOCAL_DELIVERY_PER_KG);
  const packagingCost = quantity * PACKAGING_PER_UNIT;

  const total =
    supplierPriceNgn * quantity +
    shippingCost +
    clearingCost +
    localDelivery +
    packagingCost;

  // Add 20% buffer for fees and ads
  const estimatedCost = Math.round(total * 1.2);
  const costPerUnit = Math.ceil(estimatedCost / quantity);

  // Suggest selling price
  const sellingPrice = suggestSellingPrice(costPerUnit);
  const estimatedMargin = Math.round(
    ((sellingPrice - costPerUnit) / sellingPrice) * 100,
  );

  return { estimatedCost: costPerUnit, estimatedMargin };
}
