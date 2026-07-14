import Link from "next/link";
import {
  getScoreColor,
  getVerdictStyle,
  formatNgn,
  formatNumber,
} from "@/lib/utils";
import {
  TrendingUp,
  Package,
  ShoppingCart,
  Search,
  ArrowRight,
  Activity,
  DollarSign,
  Boxes,
} from "lucide-react";

// Need cn for this file
import { cn } from "@/lib/utils";

// Mock data — replace with real API calls
const stats = [
  {
    label: "Products Researched",
    value: 127,
    change: "+12%",
    changeType: "positive" as const,
    icon: Search,
  },
  {
    label: "Saved Products",
    value: 23,
    change: "+3",
    changeType: "positive" as const,
    icon: Package,
  },
  {
    label: "Active Orders",
    value: 5,
    change: "2 arriving",
    changeType: "neutral" as const,
    icon: ShoppingCart,
  },
  {
    label: "Est. Profit (MTD)",
    value: "₦847,000",
    change: "+18%",
    changeType: "positive" as const,
    icon: DollarSign,
  },
];

const recentResearch = [
  {
    id: "rs_001",
    keyword: "car phone holder",
    status: "completed",
    topVerdict: "BUY" as const,
    topScore: 87,
    productsFound: 12,
    createdAt: "2026-07-12T10:30:00Z",
  },
  {
    id: "rs_002",
    keyword: "kitchen blender",
    status: "completed",
    topVerdict: "WATCH" as const,
    topScore: 64,
    productsFound: 8,
    createdAt: "2026-07-11T14:20:00Z",
  },
  {
    id: "rs_003",
    keyword: "beauty tool set",
    status: "running",
    topVerdict: null,
    topScore: null,
    productsFound: 0,
    createdAt: "2026-07-13T09:00:00Z",
  },
];

const topProducts = [
  {
    id: "p_001",
    title: "360° Rotating Car Phone Holder",
    score: 87,
    verdict: "BUY" as const,
    price: 2100,
    margin: 68,
    status: "saved",
  },
  {
    id: "p_002",
    title: "Mini USB Kitchen Blender",
    score: 72,
    verdict: "WATCH" as const,
    price: 3500,
    margin: 55,
    status: "saved",
  },
  {
    id: "p_003",
    title: "LED Makeup Mirror with Stand",
    score: 91,
    verdict: "BUY" as const,
    price: 1800,
    margin: 72,
    status: "ordered",
  },
];

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Overview of your import research and operations.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
                  <p className="text-2xl font-bold text-foreground mt-1">
                    {stat.value}
                  </p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Icon className="w-5 h-5 text-primary" />
                </div>
              </div>
              <div className="mt-3 flex items-center gap-1.5">
                <TrendingUp
                  className={cn(
                    "w-3.5 h-3.5",
                    stat.changeType === "positive"
                      ? "text-emerald-600"
                      : "text-muted-foreground",
                  )}
                />
                <span
                  className={cn(
                    "text-xs font-medium",
                    stat.changeType === "positive"
                      ? "text-emerald-600"
                      : "text-muted-foreground",
                  )}
                >
                  {stat.change}
                </span>
                <span className="text-xs text-muted-foreground">
                  vs last month
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Research — 2 cols */}
        <div className="lg:col-span-2 bg-card border border-border rounded-lg shadow-sm">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h2 className="font-semibold text-foreground flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" />
              Recent Research
            </h2>
            <Link
              href="/dashboard/research"
              className="text-sm text-primary hover:text-primary/80 flex items-center gap-1"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-border">
            {recentResearch.map((rs) => {
              const verdictStyle = rs.topVerdict
                ? getVerdictStyle(rs.topVerdict)
                : null;
              return (
                <div
                  key={rs.id}
                  className="flex items-center justify-between px-5 py-4 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground truncate">
                      {rs.keyword}
                    </p>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      {rs.productsFound} products found •{" "}
                      {new Date(rs.createdAt).toLocaleDateString("en-NG")}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 ml-4">
                    {rs.status === "running" ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700 border border-blue-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                        Running
                      </span>
                    ) : (
                      <>
                        {rs.topScore && (
                          <span
                            className={cn(
                              "inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border",
                              getScoreColor(rs.topScore),
                            )}
                          >
                            {rs.topScore}
                          </span>
                        )}
                        {verdictStyle && (
                          <span
                            className={cn(
                              "inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border",
                              verdictStyle.className,
                            )}
                          >
                            {verdictStyle.label}
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Products — 1 col */}
        <div className="bg-card border border-border rounded-lg shadow-sm">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h2 className="font-semibold text-foreground flex items-center gap-2">
              <Boxes className="w-4 h-4 text-primary" />
              Top Products
            </h2>
            <Link
              href="/dashboard/products"
              className="text-sm text-primary hover:text-primary/80 flex items-center gap-1"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-border">
            {topProducts.map((product) => {
              const verdict = getVerdictStyle(product.verdict);
              return (
                <Link
                  key={product.id}
                  href={`/dashboard/products/${product.id}`}
                  className="block px-5 py-4 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground text-sm truncate">
                        {product.title}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <span
                          className={cn(
                            "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border",
                            verdict.className,
                          )}
                        >
                          {verdict.label}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {formatNgn(product.price)}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span
                        className={cn(
                          "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border",
                          getScoreColor(product.score),
                        )}
                      >
                        {product.score}
                      </span>
                      <p className="text-xs text-emerald-600 mt-1 font-medium">
                        {product.margin}% margin
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-gradient-to-r from-primary/5 to-primary/10 border border-primary/20 rounded-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-foreground">
              Start a New Research Session
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              Find your next profitable product in minutes.
            </p>
          </div>
          <Link
            href="/dashboard/research/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            <Search className="w-4 h-4" />
            New Research
          </Link>
        </div>
      </div>
    </div>
  );
}
