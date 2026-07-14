"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  getScoreColor,
  getVerdictStyle,
  getStatusStyle,
  formatNgn,
  formatDate,
  formatNumber,
} from "@/lib/utils";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  Loader2,
  AlertCircle,
  Package,
  ExternalLink,
  Weight,
  Store,
  TrendingUp,
  ShoppingCart,
  History,
  Activity,
} from "lucide-react";

interface Product {
  id: string;
  title: string;
  slug: string;
  category: string;
  status: string;
  fingerprint: {
    normalizedTitle: string;
    titleWords: string[];
    category: string;
    weightGrams?: number;
    priceRange: string;
  };
  currentFacts: {
    bestPrice: number;
    bestPriceCurrency: string;
    bestPriceSource: string;
    weightGrams?: number;
    topSupplier: string;
    totalSales?: number;
  };
  listings: Array<{
    id: string;
    platform: string;
    platformListingId: string;
    url: string;
    title?: string;
    price?: number;
    currency?: string;
    sellerName?: string;
    scrapedAt: string;
  }>;
  latestResearch: {
    id: string;
    overallScore?: number;
    verdict?: "BUY" | "WATCH" | "AVOID";
    confidence?: number;
    reasoning?: string;
  } | null;
  priceHistory: Array<{ price: number; date: string }>;
  events: Array<{ type: string; occurredAt: string; source: string }>;
}

export default function ProductDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchProduct();
  }, [id]);

  async function fetchProduct() {
    try {
      const res = await fetch(`/api/products/${id}`);
      if (!res.ok) throw new Error("Failed to fetch product");
      const data = await res.json();
      setProduct(data.product);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <AlertCircle className="w-10 h-10 text-danger" />
        <p className="text-muted-foreground">{error || "Product not found"}</p>
        <Link
          href="/dashboard/products"
          className="text-sm text-primary hover:underline"
        >
          Back to products
        </Link>
      </div>
    );
  }

  const research = product.latestResearch;
  const verdict = research?.verdict ? getVerdictStyle(research.verdict) : null;

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/products"
            className="p-2 rounded-md hover:bg-muted transition-colors text-muted-foreground"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              {product.title}
            </h1>
            <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
              <span className="capitalize">
                {product.category.replace(/-/g, " ")}
              </span>
              <span>•</span>
              <span
                className={cn(
                  "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border",
                  getStatusStyle(product.status),
                )}
              >
                {product.status}
              </span>
            </div>
          </div>
        </div>
        <Link
          href={`/dashboard/procurement/new?productId=${product.id}`}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          <ShoppingCart className="w-4 h-4" />
          Procure
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Main Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Research Score */}
          {research && research.overallScore !== undefined && (
            <div className="bg-card border border-border rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Research Score
                  </p>
                  <div className="flex items-center gap-3 mt-1">
                    <span
                      className={cn(
                        "text-3xl font-bold",
                        getScoreColor(research.overallScore),
                      )}
                    >
                      {research.overallScore}
                    </span>
                    {verdict && (
                      <span
                        className={cn(
                          "inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border",
                          verdict.className,
                        )}
                      >
                        {verdict.label}
                      </span>
                    )}
                  </div>
                  {research.reasoning && (
                    <p className="text-sm text-muted-foreground mt-2">
                      {research.reasoning}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Current Facts */}
          <div className="bg-card border border-border rounded-lg p-6">
            <h2 className="font-semibold text-foreground flex items-center gap-2 mb-4">
              <Activity className="w-4 h-4 text-primary" />
              Current Facts
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-muted-foreground uppercase">
                  Best Price
                </p>
                <p className="text-lg font-semibold text-foreground mt-0.5">
                  {formatNgn(product.currentFacts.bestPrice)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {product.currentFacts.bestPriceSource}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase">
                  Supplier
                </p>
                <div className="flex items-center gap-1 mt-0.5">
                  <Store className="w-4 h-4 text-muted-foreground" />
                  <p className="text-sm font-medium text-foreground">
                    {product.currentFacts.topSupplier}
                  </p>
                </div>
              </div>
              {product.currentFacts.weightGrams && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase">
                    Weight
                  </p>
                  <div className="flex items-center gap-1 mt-0.5">
                    <Weight className="w-4 h-4 text-muted-foreground" />
                    <p className="text-sm font-medium text-foreground">
                      {product.currentFacts.weightGrams}g
                    </p>
                  </div>
                </div>
              )}
              {product.currentFacts.totalSales && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase">
                    Total Sales
                  </p>
                  <p className="text-lg font-semibold text-foreground mt-0.5">
                    {formatNumber(product.currentFacts.totalSales)}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Listings */}
          <div className="bg-card border border-border rounded-lg p-6">
            <h2 className="font-semibold text-foreground flex items-center gap-2 mb-4">
              <Package className="w-4 h-4 text-primary" />
              Active Listings
            </h2>
            <div className="space-y-3">
              {product.listings.map((listing) => (
                <div
                  key={listing.id}
                  className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/30 transition-colors"
                >
                  <div>
                    <p className="font-medium text-foreground text-sm">
                      {listing.title || listing.platformListingId}
                    </p>
                    <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                      <span className="capitalize">{listing.platform}</span>
                      <span>•</span>
                      <span>{listing.sellerName || "Unknown seller"}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {listing.price && (
                      <span className="text-sm font-medium text-foreground">
                        {formatNgn(listing.price)}
                      </span>
                    )}
                    <a
                      href={listing.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-primary"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Sidebar */}
        <div className="space-y-6">
          {/* Price History */}
          <div className="bg-card border border-border rounded-lg p-5">
            <h3 className="font-medium text-foreground flex items-center gap-2 mb-3">
              <TrendingUp className="w-4 h-4 text-primary" />
              Price History
            </h3>
            {product.priceHistory.length > 0 ? (
              <div className="space-y-2">
                {product.priceHistory.map((point, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className="text-muted-foreground">
                      {formatDate(point.date)}
                    </span>
                    <span className="font-medium text-foreground">
                      {formatNgn(point.price)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No price history yet.
              </p>
            )}
          </div>

          {/* Events */}
          <div className="bg-card border border-border rounded-lg p-5">
            <h3 className="font-medium text-foreground flex items-center gap-2 mb-3">
              <History className="w-4 h-4 text-primary" />
              Event Log
            </h3>
            <div className="space-y-3">
              {product.events.map((event, i) => (
                <div key={i} className="flex items-start gap-2 text-sm">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                  <div>
                    <p className="text-foreground">{event.type}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(event.occurredAt)} • {event.source}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
