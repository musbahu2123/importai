import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  getScoreColor,
  getVerdictStyle,
  formatNgn,
  formatNumber,
} from "@/lib/utils";
import { Package, TrendingUp, Weight, Store } from "lucide-react";

interface ProductCardProps {
  id: string;
  title: string;
  slug: string;
  category: string;
  status: string;
  score: number;
  verdict: "BUY" | "WATCH" | "AVOID";
  price: number;
  margin: number;
  supplier: string;
  sales?: number;
  weightGrams?: number;
  image?: string;
  compact?: boolean;
}

const statusLabels: Record<string, { label: string; className: string }> = {
  discovered: {
    label: "Discovered",
    className: "bg-gray-100 text-gray-700 border-gray-200",
  },
  researched: {
    label: "Researched",
    className: "bg-blue-100 text-blue-700 border-blue-200",
  },
  saved: {
    label: "Saved",
    className: "bg-emerald-100 text-emerald-700 border-emerald-200",
  },
  ordered: {
    label: "Ordered",
    className: "bg-purple-100 text-purple-700 border-purple-200",
  },
  in_transit: {
    label: "In Transit",
    className: "bg-cyan-100 text-cyan-700 border-cyan-200",
  },
  listed: {
    label: "Listed",
    className: "bg-indigo-100 text-indigo-700 border-indigo-200",
  },
  selling: {
    label: "Selling",
    className: "bg-green-100 text-green-700 border-green-200",
  },
  discontinued: {
    label: "Discontinued",
    className: "bg-red-100 text-red-700 border-red-200",
  },
};

export function ProductCard({
  id,
  title,
  slug,
  category,
  status,
  score,
  verdict,
  price,
  margin,
  supplier,
  sales,
  weightGrams,
  image,
  compact = false,
}: ProductCardProps) {
  const verdictStyle = getVerdictStyle(verdict);
  const statusStyle = statusLabels[status];
  const scoreClass = getScoreColor(score);

  if (compact) {
    return (
      <Link
        href={`/dashboard/products/${id}`}
        className="flex items-center gap-3 p-3 rounded-lg border border-border bg-card hover:bg-muted/50 transition-colors"
      >
        <div className="w-12 h-12 rounded-md bg-muted flex items-center justify-center flex-shrink-0">
          <Package className="w-5 h-5 text-muted-foreground/50" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-foreground text-sm truncate">
            {title}
          </p>
          <div className="flex items-center gap-2 mt-1">
            <span
              className={cn(
                "inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium border",
                verdictStyle.className,
              )}
            >
              {verdictStyle.label}
            </span>
            <span className="text-xs text-muted-foreground">
              {formatNgn(price)}
            </span>
          </div>
        </div>
        <span
          className={cn(
            "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border",
            scoreClass,
          )}
        >
          {score}
        </span>
      </Link>
    );
  }

  return (
    <Link
      href={`/dashboard/products/${id}`}
      className="group block bg-card border border-border rounded-lg shadow-sm overflow-hidden hover:shadow-md hover:border-primary/20 transition-all"
    >
      {/* Image */}
      <div className="aspect-[4/3] bg-muted relative overflow-hidden">
        {image ? (
          <img
            src={image}
            alt={title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <Package className="w-12 h-12 text-muted-foreground/30" />
          </div>
        )}
        {/* Overlay badges */}
        <div className="absolute top-3 left-3 flex items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border",
              verdictStyle.className,
            )}
          >
            {verdictStyle.label}
          </span>
        </div>
        <div className="absolute top-3 right-3">
          <span
            className={cn(
              "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border",
              scoreClass,
            )}
          >
            {score}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-3">
        <div>
          <h3 className="font-medium text-foreground group-hover:text-primary transition-colors line-clamp-1">
            {title}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5 capitalize">
            {category.replace(/-/g, " ")}
          </p>
        </div>

        {/* Stats row */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-foreground">
              {formatNgn(price)}
            </p>
            <div className="flex items-center gap-1 mt-0.5">
              <TrendingUp className="w-3 h-3 text-emerald-600" />
              <p className="text-xs text-emerald-600 font-medium">
                {margin}% margin
              </p>
            </div>
          </div>
          <div className="text-right space-y-1">
            {sales !== undefined && (
              <div className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
                <Store className="w-3 h-3" />
                {formatNumber(sales)}
              </div>
            )}
            {weightGrams !== undefined && (
              <div className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
                <Weight className="w-3 h-3" />
                {weightGrams}g
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-2 border-t border-border">
          <span
            className={cn(
              "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border",
              statusStyle.className,
            )}
          >
            {statusStyle.label}
          </span>
          <span className="text-xs text-muted-foreground truncate max-w-[120px]">
            {supplier}
          </span>
        </div>
      </div>
    </Link>
  );
}
