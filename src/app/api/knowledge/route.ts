import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import KnowledgeBase, {
  saveLesson,
  queryKnowledge,
  getLessonsByType,
} from "@/models/KnowledgeBase";

// POST: Save a new lesson or query existing knowledge
export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();

    // Mode: save or query
    const { mode = "query" } = body;

    if (mode === "save") {
      const {
        type,
        question,
        answer,
        researchSessionId,
        productId,
        supplierId,
        tags,
      } = body;

      if (!type || !question || !answer) {
        return NextResponse.json(
          { error: "type, question, and answer are required for save mode" },
          { status: 400 },
        );
      }

      const lesson = await saveLesson({
        type,
        question,
        answer,
        researchSessionId,
        productId,
        supplierId,
        tags,
      });

      return NextResponse.json({
        success: true,
        lesson: {
          id: lesson._id,
          type: lesson.type,
          question: lesson.question,
          answer: lesson.answer,
          createdAt: lesson.createdAt,
        },
      });
    }

    // Mode: query
    const { query, type, limit = 10 } = body;

    if (!query && !type) {
      return NextResponse.json(
        { error: "query or type is required for query mode" },
        { status: 400 },
      );
    }

    let results;

    if (query) {
      results = await queryKnowledge(query, limit);
    } else {
      results = await getLessonsByType(type, limit);
    }

    return NextResponse.json({
      success: true,
      query: query || type,
      count: results.length,
      results: results.map((r) => ({
        id: r._id,
        type: r.type,
        question: r.question,
        answer: r.answer,
        tags: r.tags,
        productId: r.productId,
        supplierId: r.supplierId,
        createdAt: r.createdAt,
      })),
    });
  } catch (error) {
    console.error("[API Knowledge POST] Error:", error);
    return NextResponse.json(
      { error: "Knowledge base operation failed" },
      { status: 500 },
    );
  }
}

// GET: Query knowledge base
export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q");
    const type = searchParams.get("type") as any;
    const productId = searchParams.get("productId");
    const limit = parseInt(searchParams.get("limit") || "10");

    if (!query && !type && !productId) {
      return NextResponse.json(
        { error: "q, type, or productId is required" },
        { status: 400 },
      );
    }

    let results: any[] = [];

    if (query) {
      results = await queryKnowledge(query, limit);
    } else if (type) {
      results = await getLessonsByType(type, limit);
    } else if (productId) {
      results = await KnowledgeBase.find({ productId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();
    }

    return NextResponse.json({
      success: true,
      query: query || type || productId,
      count: results.length,
      results: results.map((r) => ({
        id: r._id,
        type: r.type,
        question: r.question,
        answer: r.answer,
        tags: r.tags,
        productId: r.productId,
        supplierId: r.supplierId,
        createdAt: r.createdAt,
      })),
    });
  } catch (error) {
    console.error("[API Knowledge GET] Error:", error);
    return NextResponse.json(
      { error: "Knowledge base query failed" },
      { status: 500 },
    );
  }
}

// PATCH: Update a knowledge entry (add tags, refine answer)
export async function PATCH(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();
    const { id, answer, tags } = body;

    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    const update: any = {};
    if (answer) update.answer = answer;
    if (tags) update.tags = tags;
    update.updatedAt = new Date();

    const updated = await KnowledgeBase.findByIdAndUpdate(id, update, {
      new: true,
    }).lean();

    if (!updated) {
      return NextResponse.json(
        { error: "Knowledge entry not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      lesson: {
        id: updated._id,
        type: updated.type,
        question: updated.question,
        answer: updated.answer,
        tags: updated.tags,
      },
    });
  } catch (error) {
    console.error("[API Knowledge PATCH] Error:", error);
    return NextResponse.json(
      { error: "Knowledge base update failed" },
      { status: 500 },
    );
  }
}
