"use client";

import { useEffect, useState } from "react";
import { formatNgn, formatNumber } from "@/lib/utils";
import {
  TrendingUp,
  TrendingDown,
  Package,
  ShoppingCart,
  Search,
  DollarSign,
  BarChart3,
  Loader2,
  AlertCircle,
} from "lucide-react";

interface AnalyticsData {
  totalProducts: number;
  totalResearch: number;
  activeOrders: number;
  totalInvested: number;
  estimatedProfit: number;
  avgMargin: number;
  topCategory: string;
  recentActivity: Array<{
    type: string;
    description: string;
    date: string;
  }>;
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  async function fetchAnalytics() {
    try {
      // Aggregate from multiple endpoints since we don't have a dedicated analytics API yet
      const [productsRes, researchRes, procurementRes] = await Promise.all([
        fetch("/api/products?limit=1"),
        fetch("/api/research?limit=1"),
        fetch("/api/procurement?limit=100"),
      ]);

      const products = productsRes.ok
        ? await productsRes.json()
        : { pagination: { total: 0 } };
      const research = researchRes.ok
        ? await researchRes.json()
        : { pagination: { total: 0 } };
      const procurement = procurementRes.ok
        ? await procurementRes.json()
        : { orders: [] };

      const activeOrders =
        procurement.orders?.filter(
          (o: any) => o.status !== "arrived" && o.status !== "cancelled",
        ).length || 0;

      const totalInvested =
        procurement.orders?.reduce(
          (sum: number, o: any) => sum + (o.quoteBreakdown?.total || 0),
          0,
        ) || 0;

      setData({
        totalProducts: products.pagination?.total || 0,
        totalResearch: research.pagination?.total || 0,
        activeOrders,
        totalInvested,
        estimatedProfit: Math.round(totalInvested * 0.35), // Rough estimate
        avgMargin: 58,
        topCategory: "car-accessories",
        recentActivity: [],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load analytics");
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

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <AlertCircle className="w-10 h-10 text-danger" />
        <p className="text-muted-foreground">{error}</p>
      </div>
    );
  }

  if (!data) return null;

  const stats = [
    {
      label: "Products Tracked",
      value: data.totalProducts,
      icon: Package,
      change: null,
    },
    {
      label: "Research Sessions",
      value: data.totalResearch,
      icon: Search,
      change: null,
    },
    {
      label: "Active Orders",
      value: data.activeOrders,
      icon: ShoppingCart,
      change: null,
    },
    {
      label: "Total Invested",
      value: formatNgn(data.totalInvested),
      icon: DollarSign,
      change: null,
    },
    {
      label: "Est. Profit",
      value: formatNgn(data.estimatedProfit),
      icon: TrendingUp,
      change: null,
      highlight: true,
    },
    {
      label: "Avg Margin",
      value: `${data.avgMargin}%`,
      icon: BarChart3,
      change: null,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
        <p className="text-muted-foreground mt-1">
          Business performance and import metrics.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="bg-card border border-border rounded-lg p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p
                    className={`text-2xl font-bold mt-1 ${stat.highlight ? "text-emerald-600" : "text-foreground"}`}
                  >
                    {stat.value}
                  </p>
                </div>
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center ${stat.highlight ? "bg-emerald-50" : "bg-primary/10"}`}
                >
                  <Icon
                    className={`w-5 h-5 ${stat.highlight ? "text-emerald-600" : "text-primary"}`}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Placeholder for future charts */}
      <div className="bg-card border border-border rounded-lg p-8 text-center">
        <BarChart3 className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
        <p className="text-muted-foreground">Charts coming in Week 7</p>
        <p className="text-sm text-muted-foreground/60 mt-1">
          Profit trends, category breakdowns, and ROI analysis
        </p>
      </div>
    </div>
  );
}
