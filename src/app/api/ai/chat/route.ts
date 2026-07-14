import { NextRequest, NextResponse } from "next/server";
import { getAIAgent } from "@/lib/ai/agent";
import { AIAgentRequest } from "@/types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, sessionId } = body;

    if (!message || typeof message !== "string") {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 },
      );
    }

    const agent = getAIAgent();
    const response = await agent.chat({ message, sessionId });

    return NextResponse.json({
      success: true,
      response,
    });
  } catch (error) {
    console.error("[API AI Chat] Error:", error);
    return NextResponse.json(
      {
        error: "AI chat failed",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}

// Health check
export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "ai-chat",
    model: "gpt-4o",
  });
}
