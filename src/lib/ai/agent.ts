import OpenAI from "openai";
import { AIAgentRequest, AIAgentResponse, AITool } from "@/types";
import { Marketplace } from "@/types/marketplace";
import { AI_TOOLS, getToolDefinition, formatForOpenAI } from "./tools";
import { runPipeline } from "@/lib/pipeline";
import { getConnector } from "@/lib/connectors/registry";
import ResearchSession from "@/models/ResearchSession";
import { DEFAULT_WEIGHTS } from "@/lib/pipeline/stages/scorer";
import connectDB from "@/lib/db";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

interface ToolCall {
  name: string;
  params: any;
}

export class AIAgent {
  private conversationHistory: {
    role: "user" | "assistant" | "system";
    content: string;
  }[] = [];

  constructor() {
    this.conversationHistory.push({
      role: "system",
      content: `You are ImportOS AI, an expert ecommerce sourcing assistant for Nigerian importers.

Your job is to help users find profitable products to import and sell. You do NOT invent numbers or make up data. You ONLY use the tools provided to fetch real data.

Rules:
- Always call tools to get data. Never guess.
- Be concise. 2-3 sentences per response.
- Focus on actionable advice for the Nigerian market.
- When recommending, explain the profit margin and why it works.
- If data is missing, say so clearly.
- Never promise specific earnings. Use ranges and estimates.

Current date: ${new Date().toISOString().split("T")[0]}`,
    });
  }

  async chat(request: AIAgentRequest): Promise<AIAgentResponse> {
    const { message, sessionId } = request;

    this.conversationHistory.push({
      role: "user",
      content: message,
    });

    const toolDecision = await this.decideTools(message);
    let toolResults: any[] = [];
    if (toolDecision.tools.length > 0) {
      toolResults = await this.executeTools(toolDecision.tools);
    }

    const response = await this.generateResponse(message, toolResults);

    this.conversationHistory.push({
      role: "assistant",
      content: response.message,
    });

    return response;
  }

  private async decideTools(message: string): Promise<{ tools: ToolCall[] }> {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        ...this.conversationHistory,
        {
          role: "system",
          content: `Based on the user's message, decide which tools to call.

Available tools:
${AI_TOOLS.map((t) => `- ${t.name}: ${t.description}`).join("\n")}

Respond with a JSON array of tool calls:
[{"name": "tool_name", "params": {...}}]

If no tools needed, return empty array [].`,
        },
      ],
      tools: formatForOpenAI(),
      tool_choice: "auto",
      temperature: 0.2,
      max_tokens: 500,
    });

    const toolCalls = completion.choices[0].message.tool_calls;

    if (!toolCalls || toolCalls.length === 0) {
      return { tools: [] };
    }

    const tools: ToolCall[] = toolCalls.map((tc) => ({
      name: tc.function.name,
      params: JSON.parse(tc.function.arguments),
    }));

    return { tools };
  }

  private async executeTools(tools: ToolCall[]): Promise<any[]> {
    const results: any[] = [];

    for (const tool of tools) {
      try {
        const result = await this.executeTool(tool);
        results.push({ tool: tool.name, result, error: null });
      } catch (error) {
        results.push({
          tool: tool.name,
          result: null,
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }

    return results;
  }

  private async executeTool(tool: ToolCall): Promise<any> {
    switch (tool.name) {
      case "run_research":
        return await this.toolRunResearch(tool.params);
      case "get_product_evidence":
        return await this.toolGetProductEvidence(tool.params);
      case "compare_products":
        return await this.toolCompareProducts(tool.params);
      case "estimate_profit":
        return await this.toolEstimateProfit(tool.params);
      case "get_supplier_health":
        return await this.toolGetSupplierHealth(tool.params);
      case "create_procurement_order":
        return await this.toolCreateProcurementOrder(tool.params);
      case "query_knowledge":
        return await this.toolQueryKnowledge(tool.params);
      case "get_research_history":
        return await this.toolGetResearchHistory(tool.params);
      case "get_procurement_status":
        return await this.toolGetProcurementStatus(tool.params);
      default:
        throw new Error(`Unknown tool: ${tool.name}`);
    }
  }

  private async toolRunResearch(params: any): Promise<any> {
    await connectDB();

    const {
      keyword,
      category,
      maxPrice,
      maxWeightGrams,
      platforms = [Marketplace.ONE_SIX_EIGHT_EIGHT, Marketplace.PINDUODUO],
    } = params;

    const results = [];
    for (const platform of platforms) {
      try {
        const marketplace = platform as Marketplace;
        const connector = getConnector(marketplace);
        const listings = await connector.search({
          keyword,
          limit: 10,
        });

        for (const listing of listings) {
          try {
            const pipelineResult = await runPipeline(listing, {
              weights: DEFAULT_WEIGHTS,
              saveToDatabase: true,
            });
            results.push(pipelineResult);
          } catch (error) {
            console.error(
              `[AI Agent] Pipeline failed for ${marketplace}:`,
              error,
            );
          }
        }
      } catch (error) {
        console.error(`[AI Agent] Connector ${platform} failed:`, error);
      }
    }

    const session = await ResearchSession.create({
      query: {
        keyword,
        category,
        maxPrice,
        maxWeightGrams,
        platforms,
      },
      status: "completed",
      completedAt: new Date(),
      listingIds: results
        .filter((r) => r.matchedProductId)
        .map((r) => r.matchedProductId!),
      promptVersion: "v1.0",
      scoringWeights: DEFAULT_WEIGHTS,
    });

    return {
      sessionId: session._id,
      keyword,
      productsFound: results.length,
      topRecommendations: results
        .filter((r) => r.recommendation?.verdict === "BUY")
        .slice(0, 3)
        .map((r) => ({
          title: r.normalizedListing?.title,
          score: r.overallScore,
          verdict: r.recommendation?.verdict,
          reasoning: r.recommendation?.reasoning,
        })),
    };
  }

  private async toolGetProductEvidence(params: any): Promise<any> {
    const { productId } = params;
    await connectDB();
    const Product = (await import("@/models/Product")).default;
    const product = await Product.findById(productId).lean();
    if (!product) throw new Error("Product not found");
    return { product, evidence: product.currentFacts };
  }

  private async toolCompareProducts(params: any): Promise<any> {
    const { productIds } = params;
    await connectDB();
    const Product = (await import("@/models/Product")).default;
    const products = await Product.find({
      _id: { $in: productIds },
    }).lean();
    return {
      products: products.map((p) => ({
        id: p._id,
        title: p.title,
        price: p.currentFacts?.bestPrice,
        supplier: p.currentFacts?.topSupplier,
      })),
    };
  }

  private async toolEstimateProfit(params: any): Promise<any> {
    const { productId, quantity, shippingMethod } = params;
    await connectDB();
    const Product = (await import("@/models/Product")).default;
    const { calculateLandedCost } = await import("@/lib/pricing/landed-cost");
    const product = await Product.findById(productId).lean();
    if (!product) throw new Error("Product not found");

    const Listing = (await import("@/models/Listing")).default;
    const primaryListing = await Listing.findOne({
      productId: product._id.toString(),
      isLatestSnapshot: true,
    }).lean();
    if (!primaryListing) throw new Error("No listing found for product");

    const result = await calculateLandedCost({
      supplierPrice: primaryListing.price.value,
      supplierCurrency: primaryListing.currency.value,
      quantity,
      weightKg: (primaryListing.weightGrams?.value || 500) / 1000,
      dimensions: primaryListing.dimensions?.value,
      shippingMethod,
    });

    return {
      productId,
      quantity,
      costPerUnit: result.costPerUnit,
      sellingPrice: result.sellingPrice,
      profitPerUnit: result.profitPerUnit,
      marginPercent: result.marginPercent,
      roiPercent: result.roiPercent,
      breakdown: {
        productCost: result.productCost,
        shippingCost: result.shippingCost,
        clearingCost: result.clearingCost,
        localDelivery: result.localDelivery,
        packagingCost: result.packagingCost,
        paystackFee: result.paystackFee,
        adReserve: result.adReserve,
      },
    };
  }

  private async toolGetSupplierHealth(params: any): Promise<any> {
    const { supplierId } = params;
    await connectDB();
    const Listing = (await import("@/models/Listing")).default;
    const listings = await Listing.find({
      sellerId: supplierId,
      isLatestSnapshot: true,
    }).lean();

    const years = listings[0]?.sellerYears?.value || 0;
    const rating = listings[0]?.sellerRating?.value || 0;
    const totalSales = listings.reduce(
      (sum, l) => sum + (l.sales?.value || 0),
      0,
    );

    return {
      supplierId,
      name: listings[0]?.sellerName?.value || "Unknown",
      years,
      rating,
      totalSales,
      productCount: listings.length,
      healthScore: Math.min(
        100,
        Math.round(years * 10 + rating * 10 + totalSales / 100),
      ),
    };
  }

  private async toolCreateProcurementOrder(params: any): Promise<any> {
    const { productId, method, quantity, agentId } = params;
    await connectDB();
    const { createProcurementOrder } =
      await import("@/models/ProcurementOrder");
    const Product = (await import("@/models/Product")).default;
    const product = await Product.findById(productId).lean();
    if (!product) throw new Error("Product not found");

    const order = await createProcurementOrder({
      productId,
      method,
      quantity,
      agentId,
      productUrl: product.listings?.[0]?.listingId || "",
      status: "draft",
    });

    return {
      orderId: order._id,
      status: order.status,
      message: `Procurement order created. Status: ${order.status}. Next: Get quote from ${method === "agent" ? "agent" : "supplier"}.`,
    };
  }

  private async toolQueryKnowledge(params: any): Promise<any> {
    const { query } = params;
    await connectDB();
    const KnowledgeBase = (await import("@/models/KnowledgeBase")).default;
    const results = await KnowledgeBase.find({
      $or: [
        { question: { $regex: query, $options: "i" } },
        { answer: { $regex: query, $options: "i" } },
        { tags: { $in: query.split(" ") } },
      ],
    })
      .limit(5)
      .lean();

    return {
      query,
      results: results.map((r) => ({
        question: r.question,
        answer: r.answer,
        type: r.type,
        tags: r.tags,
      })),
    };
  }

  private async toolGetResearchHistory(params: any): Promise<any> {
    const { keyword, dateFrom, dateTo } = params;
    await connectDB();
    const query: any = {};
    if (keyword) query["query.keyword"] = { $regex: keyword, $options: "i" };
    if (dateFrom || dateTo) {
      query.createdAt = {};
      if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
      if (dateTo) query.createdAt.$lte = new Date(dateTo);
    }

    const sessions = await ResearchSession.find(query)
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    return {
      sessions: sessions.map((s) => ({
        id: s._id,
        keyword: s.query.keyword,
        status: s.status,
        createdAt: s.createdAt,
        topVerdict: s.recommendation?.[0]?.verdict,
      })),
    };
  }

  private async toolGetProcurementStatus(params: any): Promise<any> {
    const { orderId } = params;
    await connectDB();
    const ProcurementOrder = (await import("@/models/ProcurementOrder"))
      .default;

    const query: any = {};
    if (orderId) query._id = orderId;

    const orders = await ProcurementOrder.find(query)
      .sort({ createdAt: -1 })
      .lean();

    return {
      orders: orders.map((o) => ({
        id: o._id,
        status: o.status,
        productId: o.productId,
        quantity: o.quantity,
        method: o.method,
        trackingNumber: o.trackingNumber,
      })),
    };
  }

  private async generateResponse(
    message: string,
    toolResults: any[],
  ): Promise<AIAgentResponse> {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        ...this.conversationHistory,
        {
          role: "system",
          content: `Tool results:\n${JSON.stringify(toolResults, null, 2)}\n\nRespond to the user based on these results. Be concise and actionable.`,
        },
      ],
      temperature: 0.3,
      max_tokens: 800,
    });

    const content =
      completion.choices[0].message.content || "I processed your request.";

    return {
      message: content,
      toolCalls:
        toolResults.length > 0
          ? toolResults.map((r) => ({
              tool: r.tool,
              params: r.result,
            }))
          : undefined,
      data: toolResults.length === 1 ? toolResults[0].result : undefined,
    };
  }
}

let agentInstance: AIAgent | null = null;

export function getAIAgent(): AIAgent {
  if (!agentInstance) {
    agentInstance = new AIAgent();
  }
  return agentInstance;
}
