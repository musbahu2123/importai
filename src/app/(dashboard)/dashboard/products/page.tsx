import Link from "next/link";
import {
  getScoreColor,
  getVerdictStyle,
  formatNgn,
  formatNumber,
} from "@/lib/utils";
import {
  Package,
  Plus,
  Search,
  Filter,
  ArrowRight,
  SlidersHorizontal,
} from "lucide-react";
import { cn } from "@/lib/utils";

// Mock data — replace with API call to GET /api/products
const products = [
  {
    id: "p_001",
    title: "360° Rotating Car Phone Holder",
    slug: "360-rotating-car-phone-holder",
    category: "car-accessories",
    status: "saved",
    score: 87,
    verdict: "BUY" as const,
    price: 2100,
    currency: "NGN",
    margin: 68,
    supplier: "Shenzhen AutoTech Co.",
    sales: 12400,
    weightGrams: 180,
    image: "/images/placeholder-product.jpg",
    lastUpdated: "2026-07-12T10:30:00Z",
  },
  {
    id: "p_002",
    title: "Mini USB Kitchen Blender",
    slug: "mini-usb-kitchen-blender",
    category: "kitchen",
    status: "ordered",
    score: 72,
    verdict: "WATCH" as const,
    price: 3500,
    currency: "NGN",
    margin: 55,
    supplier: "Guangzhou KitchenPro",
    sales: 3200,
    weightGrams: 850,
    image: "/images/placeholder-product.jpg",
    lastUpdated: "2026-07-11T14:20:00Z",
  },
  {
    id: "p_003",
    title: "LED Makeup Mirror with Stand",
    slug: "led-makeup-mirror-stand",
    category: "beauty",
    status: "saved",
    score: 91,
    verdict: "BUY" as const,
    price: 1800,
    currency: "NGN",
    margin: 72,
    supplier: "Yiwu Beauty Supply",
    sales: 28700,
    weightGrams: 320,
    image: "/images/placeholder-product.jpg",
    lastUpdated: "2026-07-10T09:15:00Z",
  },
  {
    id: "p_004",
    title: "Wireless Bluetooth Earbuds",
    slug: "wireless-bluetooth-earbuds",
    category: "phone-accessories",
    status: "in_transit",
    score: 79,
    verdict: "BUY" as const,
    price: 4200,
    currency: "NGN",
    margin: 62,
    supplier: "Shenzhen AudioTech",
    sales: 56000,
    weightGrams: 45,
    image: "/images/placeholder-product.jpg",
    lastUpdated: "2026-07-09T16:45:00Z",
  },
  {
    id: "p_005",
    title: "Portable Car Vacuum Cleaner",
    slug: "portable-car-vacuum-cleaner",
    category: "car-accessories",
    status: "discovered",
    score: 58,
    verdict: "AVOID" as const,
    price: 6800,
    currency: "NGN",
    margin: 35,
    supplier: "Dongguan CleanTech",
    sales: 890,
    weightGrams: 1200,
    image: "/images/placeholder-product.jpg",
    lastUpdated: "2026-07-08T11:00:00Z",
  },
  {
    id: "p_006",
    title: "Silicone Kitchen Utensil Set",
    slug: "silicone-kitchen-utensil-set",
    category: "kitchen",
    status: "saved",
    score: 83,
    verdict: "BUY" as const,
    price: 1500,
    currency: "NGN",
    margin: 70,
    supplier: "Ningbo HomeGoods",
    sales: 15400,
    weightGrams: 280,
    image: "/images/placeholder-product.jpg",
    lastUpdated: "2026-07-07T13:30:00Z",
  },
];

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

export default function ProductsPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Products</h1>
          <p className="text-muted-foreground mt-1">
            {products.length} products tracked across all stages.
          </p>
        </div>
        <button className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 transition-colors">
          <Plus className="w-4 h-4" />
          Add Product
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search products..."
            className="w-full pl-9 pr-4 py-2 rounded-md border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div className="flex items-center gap-2">
          <button className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-border bg-background text-sm text-muted-foreground hover:bg-muted transition-colors">
            <Filter className="w-4 h-4" />
            Status
          </button>
          <button className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-border bg-background text-sm text-muted-foreground hover:bg-muted transition-colors">
            <SlidersHorizontal className="w-4 h-4" />
            Category
          </button>
        </div>
      </div>

      {/* Product Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {products.map((product) => {
          const verdict = getVerdictStyle(product.verdict);
          const status = statusLabels[product.status];
          const scoreClass = getScoreColor(product.score);

          return (
            <Link
              key={product.id}
              href={`/dashboard/products/${product.id}`}
              className="group bg-card border border-border rounded-lg shadow-sm overflow-hidden hover:shadow-md hover:border-primary/20 transition-all"
            >
              {/* Image placeholder */}
              <div className="aspect-[4/3] bg-muted relative overflow-hidden">
                <div className="absolute inset-0 flex items-center justify-center">
                  <Package className="w-12 h-12 text-muted-foreground/30" />
                </div>
                {/* Badges overlay */}
                <div className="absolute top-3 left-3 flex items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border",
                      verdict.className,
                    )}
                  >
                    {verdict.label}
                  </span>
                </div>
                <div className="absolute top-3 right-3">
                  <span
                    className={cn(
                      "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border",
                      scoreClass,
                    )}
                  >
                    {product.score}
                  </span>
                </div>
              </div>

              {/* Content */}
              <div className="p-4 space-y-3">
                <div>
                  <h3 className="font-medium text-foreground group-hover:text-primary transition-colors line-clamp-1">
                    {product.title}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5 capitalize">
                    {product.category.replace(/-/g, " ")}
                  </p>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {formatNgn(product.price)}
                    </p>
                    <p className="text-xs text-emerald-600 font-medium">
                      {product.margin}% margin
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">
                      {formatNumber(product.sales)} sales
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {product.weightGrams}g
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-border">
                  <span
                    className={cn(
                      "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border",
                      status.className,
                    )}
                  >
                    {status.label}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {product.supplier}
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
