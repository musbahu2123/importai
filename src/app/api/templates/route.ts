import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import ResearchTemplate, {
  createTemplate,
  getActiveTemplates,
  updateLastRun,
} from "@/models/ResearchTemplate";

// GET: List all templates
export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get("active") === "true";
    const autoRunOnly = searchParams.get("autoRun") === "true";

    let query: any = {};
    if (activeOnly) query.isActive = true;
    if (autoRunOnly) query = { ...query, autoRun: true, isActive: true };

    const templates = await ResearchTemplate.find(query)
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      templates: templates.map((t) => ({
        id: t._id,
        name: t.name,
        query: t.query,
        weights: t.weights,
        autoRun: t.autoRun,
        autoRunSchedule: t.autoRunSchedule,
        notifyOnResults: t.notifyOnResults,
        isActive: t.isActive,
        lastRunAt: t.lastRunAt,
        lastRunResults: t.lastRunResults,
        createdAt: t.createdAt,
      })),
      count: templates.length,
    });
  } catch (error) {
    console.error("[API Templates GET] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch templates" },
      { status: 500 },
    );
  }
}

// POST: Create new template
export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();
    const {
      name,
      keyword,
      category,
      maxPrice,
      maxWeightGrams,
      platforms = ["1688"],
      minProfitMargin,
      excludeKeywords,
      weights,
      autoRun,
      autoRunSchedule,
      notifyOnResults,
    } = body;

    if (!name || !keyword) {
      return NextResponse.json(
        { error: "name and keyword are required" },
        { status: 400 },
      );
    }

    const template = await createTemplate({
      name,
      keyword,
      category,
      maxPrice,
      maxWeightGrams,
      platforms,
      weights,
      autoRun,
      autoRunSchedule,
    });

    // Update notifyOnResults if provided
    if (notifyOnResults !== undefined) {
      await ResearchTemplate.findByIdAndUpdate(template._id, {
        notifyOnResults,
      });
    }

    return NextResponse.json({
      success: true,
      template: {
        id: template._id,
        name: template.name,
        query: template.query,
        weights: template.weights,
        autoRun: template.autoRun,
        autoRunSchedule: template.autoRunSchedule,
        notifyOnResults: template.notifyOnResults,
        createdAt: template.createdAt,
      },
      message: "Template created successfully",
    });
  } catch (error) {
    console.error("[API Templates POST] Error:", error);
    return NextResponse.json(
      { error: "Failed to create template" },
      { status: 500 },
    );
  }
}

// PATCH: Update template
export async function PATCH(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    const template = await ResearchTemplate.findById(id).lean();

    if (!template) {
      return NextResponse.json(
        { error: "Template not found" },
        { status: 404 },
      );
    }

    const update: any = {};

    if (updates.name) update.name = updates.name;
    if (updates.keyword !== undefined)
      update["query.keyword"] = updates.keyword;
    if (updates.category !== undefined)
      update["query.category"] = updates.category;
    if (updates.maxPrice !== undefined)
      update["query.maxPrice"] = updates.maxPrice;
    if (updates.maxWeightGrams !== undefined)
      update["query.maxWeightGrams"] = updates.maxWeightGrams;
    if (updates.platforms) update["query.platforms"] = updates.platforms;
    if (updates.minProfitMargin !== undefined)
      update["query.minProfitMargin"] = updates.minProfitMargin;
    if (updates.excludeKeywords)
      update["query.excludeKeywords"] = updates.excludeKeywords;
    if (updates.weights) update.weights = updates.weights;
    if (updates.autoRun !== undefined) update.autoRun = updates.autoRun;
    if (updates.autoRunSchedule)
      update.autoRunSchedule = updates.autoRunSchedule;
    if (updates.notifyOnResults !== undefined)
      update.notifyOnResults = updates.notifyOnResults;
    if (updates.isActive !== undefined) update.isActive = updates.isActive;

    update.updatedAt = new Date();

    const updated = await ResearchTemplate.findByIdAndUpdate(id, update, {
      new: true,
    }).lean();

    return NextResponse.json({
      success: true,
      template: {
        id: updated?._id,
        name: updated?.name,
        query: updated?.query,
        weights: updated?.weights,
        autoRun: updated?.autoRun,
        isActive: updated?.isActive,
      },
      message: "Template updated successfully",
    });
  } catch (error) {
    console.error("[API Templates PATCH] Error:", error);
    return NextResponse.json(
      { error: "Failed to update template" },
      { status: 500 },
    );
  }
}

// DELETE: Delete (soft delete - set isActive false)
export async function DELETE(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    const template = await ResearchTemplate.findByIdAndUpdate(
      id,
      { isActive: false, updatedAt: new Date() },
      { new: true },
    ).lean();

    if (!template) {
      return NextResponse.json(
        { error: "Template not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Template deactivated",
    });
  } catch (error) {
    console.error("[API Templates DELETE] Error:", error);
    return NextResponse.json(
      { error: "Failed to delete template" },
      { status: 500 },
    );
  }
}
