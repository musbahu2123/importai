import { AITool } from "@/types";
import { Marketplace, SUPPLIER_SOURCES } from "@/types/marketplace";

const supplierList = SUPPLIER_SOURCES.filter(
  (m) => m === Marketplace.ONE_SIX_EIGHT_EIGHT || m === Marketplace.PINDUODUO,
).join(", ");

export const AI_TOOLS: AITool[] = [
  {
    name: "run_research",
    description:
      "Create a research session to find products across marketplaces. Returns scored, explained results.",
    parameters: {
      keyword: {
        type: "string",
        description:
          'Product keyword to search (e.g., "car phone holder", "kitchen blender")',
        required: true,
      },
      category: {
        type: "string",
        description:
          "Optional category filter (car-accessories, kitchen, phone-accessories, etc.)",
        required: false,
      },
      maxPrice: {
        type: "number",
        description: "Maximum price in NGN",
        required: false,
      },
      maxWeightGrams: {
        type: "number",
        description: "Maximum weight in grams",
        required: false,
      },
      platforms: {
        type: "array",
        description: `Platforms to search (default: ["1688", "pinduoduo"]). Available: ${supplierList}`,
        required: false,
      },
    },
  },
  {
    name: "get_product_evidence",
    description:
      "Get raw evidence for a specific product including prices, sales, reviews, and supplier info.",
    parameters: {
      productId: {
        type: "string",
        description: "MongoDB product ID",
        required: true,
      },
    },
  },
  {
    name: "compare_products",
    description:
      "Compare 2-3 products side by side with scores, evidence, and recommendations.",
    parameters: {
      productIds: {
        type: "array",
        description: "Array of 2-3 product IDs to compare",
        required: true,
      },
    },
  },
  {
    name: "estimate_profit",
    description:
      "Run landed cost calculation for a product including shipping, clearing, and fees.",
    parameters: {
      productId: {
        type: "string",
        description: "Product ID",
        required: true,
      },
      quantity: {
        type: "number",
        description: "Number of units to import",
        required: true,
      },
      shippingMethod: {
        type: "string",
        description: "air or sea",
        required: true,
      },
      shippingCompanyId: {
        type: "string",
        description:
          "Shipping company ID (optional - uses cheapest if not specified)",
        required: false,
      },
    },
  },
  {
    name: "get_supplier_health",
    description: "Get supplier health score and interaction history.",
    parameters: {
      supplierId: {
        type: "string",
        description: "Supplier ID or sellerId",
        required: true,
      },
    },
  },
  {
    name: "create_procurement_order",
    description: "Start procurement workflow for a researched product.",
    parameters: {
      productId: {
        type: "string",
        description: "Product ID to procure",
        required: true,
      },
      method: {
        type: "string",
        description:
          "direct (pay supplier yourself) or agent (use ChinaDojo/SkyJet)",
        required: true,
      },
      quantity: {
        type: "number",
        description: "Number of units",
        required: true,
      },
      agentId: {
        type: "string",
        description: "Agent ID if method is agent",
        required: false,
      },
    },
  },
  {
    name: "query_knowledge",
    description: "Search past research decisions and lessons learned.",
    parameters: {
      query: {
        type: "string",
        description:
          'Natural language query (e.g., "Why did we reject blenders?")',
        required: true,
      },
    },
  },
  {
    name: "get_research_history",
    description: "Get past research sessions with results and decisions.",
    parameters: {
      keyword: {
        type: "string",
        description: "Filter by keyword",
        required: false,
      },
      dateFrom: {
        type: "string",
        description: "Start date (YYYY-MM-DD)",
        required: false,
      },
      dateTo: {
        type: "string",
        description: "End date (YYYY-MM-DD)",
        required: false,
      },
    },
  },
  {
    name: "get_procurement_status",
    description: "Check status of procurement orders.",
    parameters: {
      orderId: {
        type: "string",
        description:
          "Procurement order ID (optional - returns all if not specified)",
        required: false,
      },
    },
  },
];

export function getToolDefinition(name: string): AITool | undefined {
  return AI_TOOLS.find((t) => t.name === name);
}

export function getAllToolDefinitions(): AITool[] {
  return AI_TOOLS;
}

export function formatForOpenAI(): any[] {
  return AI_TOOLS.map((tool) => ({
    type: "function",
    function: {
      name: tool.name,
      description: tool.description,
      parameters: {
        type: "object",
        properties: Object.entries(tool.parameters).reduce(
          (acc, [key, value]) => {
            acc[key] = {
              type: value.type,
              description: value.description,
            };
            return acc;
          },
          {} as any,
        ),
        required: Object.entries(tool.parameters)
          .filter(([, value]) => value.required)
          .map(([key]) => key),
      },
    },
  }));
}
