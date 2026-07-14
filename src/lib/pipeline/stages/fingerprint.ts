import { ProductFingerprint } from "@/types";
import { PipelineResult, addStageTiming, addError } from "../PipelineResult";

const CATEGORY_KEYWORDS: { [key: string]: string[] } = {
  "car-accessories": [
    "car",
    "auto",
    "vehicle",
    "automotive",
    "dashboard",
    "steering",
    "tire",
    "wheel",
  ],
  kitchen: [
    "kitchen",
    "cooking",
    "blender",
    "mixer",
    "food",
    "chef",
    "utensil",
    "appliance",
  ],
  "phone-accessories": [
    "phone",
    "mobile",
    "charger",
    "cable",
    "case",
    "screen protector",
    "holder",
    "stand",
  ],
  beauty: [
    "beauty",
    "makeup",
    "skincare",
    "cosmetic",
    "hair",
    "nail",
    "facial",
  ],
  "home-gadgets": [
    "home",
    "house",
    "cleaning",
    "organizer",
    "storage",
    "decoration",
    "furniture",
  ],
  "smart-gadgets": [
    "smart",
    "wireless",
    "bluetooth",
    "digital",
    "electronic",
    "gadget",
    "tech",
  ],
  sports: [
    "sports",
    "fitness",
    "gym",
    "exercise",
    "workout",
    "yoga",
    "running",
  ],
};

function detectCategory(title: string): string {
  const words = title.toLowerCase().split(/\s+/);

  let bestCategory = "general";
  let bestScore = 0;

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    const score = keywords.filter((kw) =>
      words.some((w) => w.includes(kw)),
    ).length;
    if (score > bestScore) {
      bestScore = score;
      bestCategory = category;
    }
  }

  return bestCategory;
}

function extractTitleWords(title: string): string[] {
  // Remove common fluff words
  const fluff = [
    "the",
    "a",
    "an",
    "and",
    "or",
    "but",
    "in",
    "on",
    "at",
    "to",
    "for",
    "of",
    "with",
    "by",
  ];

  return title
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 2 && !fluff.includes(w))
    .filter((v, i, a) => a.indexOf(v) === i); // deduplicate
}

function determinePriceRange(
  priceNgn: number,
): "under-10" | "10-50" | "50-100" | "100-500" | "500-plus" {
  if (priceNgn < 2100) return "under-10";
  if (priceNgn < 10500) return "10-50";
  if (priceNgn < 21000) return "50-100";
  if (priceNgn < 105000) return "100-500";
  return "500-plus";
}

export async function fingerprintStage(
  result: PipelineResult,
): Promise<PipelineResult> {
  const startTime = Date.now();

  try {
    if (!result.normalizedListing) {
      throw new Error("Normalizer must run before fingerprint stage");
    }

    const nl = result.normalizedListing;

    const fingerprint: ProductFingerprint = {
      normalizedTitle: nl.title,
      titleWords: extractTitleWords(nl.title),
      category: detectCategory(nl.title),
      weightGrams: nl.weightGrams,
      priceRange: determinePriceRange(nl.priceNgn),
    };

    result.fingerprint = fingerprint;
    addStageTiming(result, "fingerprint", startTime);
  } catch (error) {
    addError(
      result,
      "fingerprint",
      error instanceof Error ? error.message : "Unknown error",
    );
  }

  return result;
}
