import { PipelineResult, addStageTiming, addError } from "../PipelineResult";
import { AIRecommendation } from "@/types";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

function buildEvidenceSummary(result: PipelineResult): string[] {
  const evidence = result.evidence;
  const scores = result.scores;
  const nl = result.normalizedListing;

  if (!evidence || !scores || !nl) {
    return ["Insufficient data for evidence summary"];
  }

  const summary: string[] = [];

  // Price evidence
  summary.push(
    `Price: ${nl.originalPrice} ${nl.originalCurrency} (${nl.priceNgn} NGN)`,
  );

  // Weight evidence
  if (nl.weightGrams) {
    summary.push(`Weight: ${nl.weightGrams}g`);
  }

  // Supplier evidence
  if (evidence.facts.supplierYears) {
    summary.push(`Supplier: ${evidence.facts.supplierYears} years in business`);
  }

  // Sales evidence
  if (evidence.facts.sales) {
    summary.push(`Sales: ${evidence.facts.sales} orders`);
  }

  // Reviews evidence
  if (evidence.facts.reviews) {
    summary.push(`Reviews: ${evidence.facts.reviews}`);
  }

  // Score evidence
  summary.push(
    `Demand: ${scores.demand.value}/100 - ${scores.demand.explanation}`,
  );
  summary.push(
    `Competition: ${scores.competition.value}/100 - ${scores.competition.explanation}`,
  );
  summary.push(
    `Profit: ${scores.profit.value}/100 - ${scores.profit.explanation}`,
  );
  summary.push(
    `Shipping: ${scores.shipping.value}/100 - ${scores.shipping.explanation}`,
  );
  summary.push(
    `Supplier: ${scores.supplier.value}/100 - ${scores.supplier.explanation}`,
  );

  return summary;
}

function determineVerdict(overallScore: number): "BUY" | "WATCH" | "AVOID" {
  if (overallScore >= 75) return "BUY";
  if (overallScore >= 50) return "WATCH";
  return "AVOID";
}

export async function explainerStage(
  result: PipelineResult,
): Promise<PipelineResult> {
  const startTime = Date.now();

  try {
    if (!result.scores || result.overallScore === undefined) {
      throw new Error("Scorer must run before explainer stage");
    }

    const evidenceSummary = buildEvidenceSummary(result);
    const verdict = determineVerdict(result.overallScore);

    // Build prompt for GPT-4o
    const prompt = `You are an expert ecommerce sourcing analyst for the Nigerian market.

Analyze this product and explain whether it should be imported and sold.

OVERALL SCORE: ${result.overallScore}/100
VERDICT: ${verdict}

EVIDENCE:
${evidenceSummary.join("\n")}

RULES:
- Be concise (3-5 sentences max)
- Focus on the Nigerian market context
- Mention specific numbers from the evidence
- If BUY, explain the strongest profit driver
- If WATCH, explain what would need to improve
- If AVOID, explain the dealbreaker
- Never invent numbers not in the evidence

Respond in this exact format:
VERDICT: [BUY/WATCH/AVOID]
CONFIDENCE: [0.0-1.0]
REASONING: [Your analysis]`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
      max_tokens: 300,
    });

    const response = completion.choices[0].message.content || "";

    // Parse response
    const verdictMatch = response.match(/VERDICT:\s*(BUY|WATCH|AVOID)/);
    const confidenceMatch = response.match(/CONFIDENCE:\s*(0?\.\d+|1\.0|1)/);
    const reasoningMatch = response.match(/REASONING:\s*([\s\S]+)/);

    const parsedVerdict =
      (verdictMatch?.[1] as "BUY" | "WATCH" | "AVOID") || verdict;
    const confidence = parseFloat(confidenceMatch?.[1] || "0.5");
    const reasoning =
      reasoningMatch?.[1]?.trim() ||
      "Analysis completed. See scores for details.";

    const recommendation: AIRecommendation = {
      verdict: parsedVerdict,
      confidence: Math.min(1, Math.max(0, confidence)),
      reasoning,
      evidenceSummary,
    };

    result.recommendation = recommendation;
    addStageTiming(result, "explainer", startTime);
  } catch (error) {
    // Fallback: create recommendation without AI if API fails
    const evidenceSummary = buildEvidenceSummary(result);
    const verdict = determineVerdict(result.overallScore || 0);

    result.recommendation = {
      verdict,
      confidence: 0.5,
      reasoning: `Score: ${result.overallScore}/100. ${verdict === "BUY" ? "Strong candidate" : verdict === "WATCH" ? "Promising but needs validation" : "Too risky at current metrics"}. (AI explainer failed: ${error instanceof Error ? error.message : "Unknown error"})`,
      evidenceSummary,
    };

    addError(
      result,
      "explainer",
      error instanceof Error ? error.message : "Unknown error",
    );
  }

  return result;
}
