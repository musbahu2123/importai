import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import ShippingCompany from "@/models/ShippingCompany";
import {
  getShippingQuotes,
  getBestShippingOption,
  ShippingQuoteRequest,
} from "@/lib/pricing/shipping";
import { convertShippingCost } from "@/lib/pricing/shipping";

// GET: List shipping companies
export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get("active") === "true";

    const query = activeOnly ? { isActive: true } : {};

    const companies = await ShippingCompany.find(query)
      .sort({ rating: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      companies: companies.map((c) => ({
        id: c._id,
        name: c.name,
        slug: c.slug,
        contact: c.contact,
        warehouseAddress: c.warehouseAddress,
        rates: c.rates,
        services: c.services,
        notes: c.notes,
        rating: c.rating,
        isActive: c.isActive,
      })),
      count: companies.length,
    });
  } catch (error) {
    console.error("[API Shipping GET] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch shipping companies" },
      { status: 500 },
    );
  }
}

// POST: Get shipping quotes for a product
export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();
    const {
      weightKg,
      dimensions,
      value,
      urgency = "standard",
      productCategory,
      preference = "balanced",
    } = body;

    if (!weightKg || weightKg <= 0) {
      return NextResponse.json(
        { error: "weightKg is required and must be > 0" },
        { status: 400 },
      );
    }

    const quoteRequest: ShippingQuoteRequest = {
      weightKg,
      dimensions,
      value: value || 0,
      urgency: urgency as "standard" | "express",
      productCategory,
    };

    // Get all quotes
    const quotes = await getShippingQuotes(quoteRequest);

    // Get best option based on preference
    const bestOption = await getBestShippingOption(
      quoteRequest,
      preference as any,
    );

    // Convert all quotes to NGN for display
    const quotesInNgn = await Promise.all(
      quotes.map(async (q) => ({
        ...q,
        costNgn: await convertShippingCost(q),
      })),
    );

    if (bestOption) {
      var bestInNgn = await convertShippingCost(bestOption);
    }

    return NextResponse.json({
      success: true,
      request: {
        weightKg,
        dimensions,
        value,
        urgency,
        preference,
      },
      quotes: quotesInNgn,
      bestOption: bestOption
        ? {
            ...bestOption,
            costNgn: bestInNgn,
          }
        : null,
      recommendation: bestOption
        ? {
            company: bestOption.companyName,
            method: bestOption.method,
            costUsd: bestOption.cost,
            costNgn: bestInNgn,
            deliveryDays: bestOption.deliveryDays,
            reason: bestOption.recommendationReason,
          }
        : "No shipping options available for these parameters",
    });
  } catch (error) {
    console.error("[API Shipping POST] Error:", error);
    return NextResponse.json(
      { error: "Failed to get shipping quotes" },
      { status: 500 },
    );
  }
}

// PATCH: Update shipping company rates (manual update from WhatsApp replies)
export async function PATCH(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();
    const { id, rates, notes, rating, isActive } = body;

    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    const update: any = {};
    if (rates) update.rates = rates;
    if (notes !== undefined) update.notes = notes;
    if (rating !== undefined) update.rating = rating;
    if (isActive !== undefined) update.isActive = isActive;
    update.updatedAt = new Date();

    const company = await ShippingCompany.findByIdAndUpdate(id, update, {
      new: true,
    }).lean();

    if (!company) {
      return NextResponse.json(
        { error: "Shipping company not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      company: {
        id: company._id,
        name: company.name,
        rates: company.rates,
        notes: company.notes,
        rating: company.rating,
        isActive: company.isActive,
      },
      message: "Shipping company updated",
    });
  } catch (error) {
    console.error("[API Shipping PATCH] Error:", error);
    return NextResponse.json(
      { error: "Failed to update shipping company" },
      { status: 500 },
    );
  }
}
