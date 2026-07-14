import { PipelineResult, addStageTiming, addError } from "../PipelineResult";
import { ProductScores, ScoreDetail } from "@/types";

// Default weights - configurable per research session
export const DEFAULT_WEIGHTS = {
  demand: 0.25,
  competition: 0.2,
  profit: 0.3,
  shipping: 0.15,
  supplier: 0.1,
};

// Scoring functions - hard math, no AI

function scoreDemand(evidence: any): ScoreDetail {
  let score = 50; // baseline
  const reasons: string[] = [];

  // Sales volume signal
  if (evidence.facts.sales) {
    if (evidence.facts.sales > 10000) {
      score += 25;
      reasons.push(`Very high sales: ${evidence.facts.sales}+ orders`);
    } else if (evidence.facts.sales > 1000) {
      score += 15;
      reasons.push(`Strong sales: ${evidence.facts.sales} orders`);
    } else if (evidence.facts.sales > 100) {
      score += 5;
      reasons.push(`Moderate sales: ${evidence.facts.sales} orders`);
    }
  }

  // Reviews signal
  if (evidence.facts.reviews) {
    if (evidence.facts.reviews > 500) {
      score += 10;
      reasons.push(`Many reviews: ${evidence.facts.reviews}`);
    } else if (evidence.facts.reviews > 50) {
      score += 5;
      reasons.push(`Some reviews: ${evidence.facts.reviews}`);
    }
  }

  // Ad count signal (if available)
  if (evidence.facts.adCount) {
    if (evidence.facts.adCount > 10) {
      score += 10;
      reasons.push(`High ad activity: ${evidence.facts.adCount} active ads`);
    }
  }

  score = Math.min(100, Math.max(0, score));

  return {
    value: score,
    explanation:
      reasons.length > 0
        ? reasons.join(". ")
        : "Limited demand signals available",
  };
}

function scoreCompetition(evidence: any): ScoreDetail {
  let score = 50;
  const reasons: string[] = [];

  // Fewer reviews = less established competition (opportunity)
  // More reviews = saturated market
  if (evidence.facts.reviews) {
    if (evidence.facts.reviews > 5000) {
      score -= 20;
      reasons.push("Market appears saturated with many reviews");
    } else if (evidence.facts.reviews > 1000) {
      score -= 10;
      reasons.push("Moderate competition");
    } else if (evidence.facts.reviews < 100) {
      score += 15;
      reasons.push("Low competition - early market");
    }
  }

  // Sales to reviews ratio
  if (evidence.facts.sales && evidence.facts.reviews) {
    const ratio = evidence.facts.sales / evidence.facts.reviews;
    if (ratio > 50) {
      score += 10;
      reasons.push("High sales-to-reviews ratio indicates strong demand");
    }
  }

  score = Math.min(100, Math.max(0, score));

  return {
    value: score,
    explanation:
      reasons.length > 0 ? reasons.join(". ") : "Competition level unclear",
  };
}

function scoreProfit(evidence: any): ScoreDetail {
  let score = 50;
  const reasons: string[] = [];

  const price = evidence.facts.price || 0;

  // Price range scoring for Nigerian market
  if (price > 0) {
    if (price < 2100) {
      // Under ~$1.40 or ~¥10
      score += 20;
      reasons.push("Very low cost - high margin potential");
    } else if (price < 10500) {
      // Under ~$7 or ~¥50
      score += 15;
      reasons.push("Low cost - good margin potential");
    } else if (price < 21000) {
      // Under ~$14 or ~¥100
      score += 5;
      reasons.push("Moderate cost");
    } else {
      score -= 10;
      reasons.push("Higher cost - margin pressure");
    }
  }

  // Weight-based shipping estimate
  const weight = evidence.facts.weight;
  if (weight) {
    if (weight < 200) {
      score += 15;
      reasons.push("Very lightweight - low shipping cost");
    } else if (weight < 500) {
      score += 10;
      reasons.push("Lightweight - reasonable shipping");
    } else if (weight < 1000) {
      score += 0;
      reasons.push("Moderate weight");
    } else {
      score -= 15;
      reasons.push("Heavy - high shipping cost will eat margin");
    }
  }

  score = Math.min(100, Math.max(0, score));

  return {
    value: score,
    explanation:
      reasons.length > 0
        ? reasons.join(". ")
        : "Profit potential unclear - need more data",
  };
}

function scoreShipping(evidence: any): ScoreDetail {
  let score = 50;
  const reasons: string[] = [];

  const weight = evidence.facts.weight;

  if (weight) {
    if (weight < 100) {
      score = 95;
      reasons.push("Extremely light - air shipping very cheap");
    } else if (weight < 250) {
      score = 85;
      reasons.push("Very light - air shipping affordable");
    } else if (weight < 500) {
      score = 70;
      reasons.push("Light - standard air shipping");
    } else if (weight < 1000) {
      score = 50;
      reasons.push("Moderate weight - shipping cost significant");
    } else if (weight < 2000) {
      score = 30;
      reasons.push("Heavy - consider sea freight or avoid");
    } else {
      score = 10;
      reasons.push("Very heavy - shipping will dominate cost");
    }
  } else {
    reasons.push("Weight unknown - shipping cost uncertain");
  }

  score = Math.min(100, Math.max(0, score));

  return {
    value: score,
    explanation: reasons.join(". "),
  };
}

function scoreSupplier(evidence: any): ScoreDetail {
  let score = 50;
  const reasons: string[] = [];

  const years = evidence.facts.supplierYears;

  if (years) {
    if (years >= 5) {
      score += 25;
      reasons.push(`Established supplier: ${years} years`);
    } else if (years >= 3) {
      score += 15;
      reasons.push(`Experienced supplier: ${years} years`);
    } else if (years >= 1) {
      score += 5;
      reasons.push(`Relatively new: ${years} years`);
    } else {
      score -= 10;
      reasons.push("Very new supplier - higher risk");
    }
  } else {
    reasons.push("Supplier history unknown");
  }

  score = Math.min(100, Math.max(0, score));

  return {
    value: score,
    explanation: reasons.join(". "),
  };
}

export async function scorerStage(
  result: PipelineResult,
  weights: { [key: string]: number } = DEFAULT_WEIGHTS,
): Promise<PipelineResult> {
  const startTime = Date.now();

  try {
    if (!result.evidence) {
      throw new Error("Evidence must run before scorer stage");
    }

    const evidence = result.evidence;

    const scores: ProductScores = {
      demand: scoreDemand(evidence),
      competition: scoreCompetition(evidence),
      profit: scoreProfit(evidence),
      shipping: scoreShipping(evidence),
      supplier: scoreSupplier(evidence),
    };

    // Calculate weighted overall score
    const overallScore = Math.round(
      scores.demand.value * weights.demand +
        scores.competition.value * weights.competition +
        scores.profit.value * weights.profit +
        scores.shipping.value * weights.shipping +
        scores.supplier.value * weights.supplier,
    );

    result.scores = scores;
    result.overallScore = overallScore;

    addStageTiming(result, "scorer", startTime);
  } catch (error) {
    addError(
      result,
      "scorer",
      error instanceof Error ? error.message : "Unknown error",
    );
  }

  return result;
}
