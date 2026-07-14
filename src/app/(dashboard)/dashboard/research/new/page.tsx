"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  Search,
  ArrowLeft,
  Loader2,
  SlidersHorizontal,
  Check,
  Globe,
} from "lucide-react";

const categories = [
  { value: "", label: "All Categories" },
  { value: "car-accessories", label: "Car Accessories" },
  { value: "kitchen", label: "Kitchen" },
  { value: "phone-accessories", label: "Phone Accessories" },
  { value: "beauty", label: "Beauty" },
  { value: "home-gadgets", label: "Home Gadgets" },
  { value: "smart-gadgets", label: "Smart Gadgets" },
  { value: "sports", label: "Sports & Fitness" },
];

const platforms = [
  { id: "1688", label: "1688.com", icon: Globe },
  { id: "jumia", label: "Jumia", icon: Globe },
];

const defaultWeights = {
  demand: 25,
  competition: 20,
  profit: 30,
  shipping: 15,
  supplier: 10,
};

export default function NewResearchPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([
    "1688",
  ]);
  const [weights, setWeights] = useState(defaultWeights);

  const [formData, setFormData] = useState({
    keyword: "",
    category: "",
    maxPrice: "",
    maxWeightGrams: "",
  });

  const togglePlatform = (id: string) => {
    setSelectedPlatforms((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.keyword.trim()) return;

    setLoading(true);

    try {
      const response = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          keyword: formData.keyword,
          category: formData.category || undefined,
          maxPrice: formData.maxPrice ? parseInt(formData.maxPrice) : undefined,
          maxWeightGrams: formData.maxWeightGrams
            ? parseInt(formData.maxWeightGrams)
            : undefined,
          platforms: selectedPlatforms,
          weights: {
            demand: weights.demand / 100,
            competition: weights.competition / 100,
            profit: weights.profit / 100,
            shipping: weights.shipping / 100,
            supplier: weights.supplier / 100,
          },
        }),
      });

      if (!response.ok) throw new Error("Research failed");

      const data = await response.json();
      router.push(`/dashboard/research/${data.session.id}`);
    } catch (error) {
      console.error("Research error:", error);
      setLoading(false);
    }
  };

  const totalWeight = Object.values(weights).reduce((a, b) => a + b, 0);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard/research"
          className="p-2 rounded-md hover:bg-muted transition-colors text-muted-foreground"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-foreground">New Research</h1>
          <p className="text-muted-foreground mt-1">
            Find and score products across marketplaces.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Main Card */}
        <div className="bg-card border border-border rounded-lg shadow-sm p-6 space-y-6">
          {/* Keyword */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">
              Product Keyword <span className="text-danger">*</span>
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                value={formData.keyword}
                onChange={(e) =>
                  setFormData({ ...formData, keyword: e.target.value })
                }
                placeholder="e.g., car phone holder, kitchen blender..."
                className="w-full pl-9 pr-4 py-2.5 rounded-md border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                required
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Enter a product keyword to search across connected marketplaces.
            </p>
          </div>

          {/* Category + Limits Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Category
              </label>
              <select
                value={formData.category}
                onChange={(e) =>
                  setFormData({ ...formData, category: e.target.value })
                }
                className="w-full px-3 py-2.5 rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {categories.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Max Price (₦)
              </label>
              <input
                type="number"
                value={formData.maxPrice}
                onChange={(e) =>
                  setFormData({ ...formData, maxPrice: e.target.value })
                }
                placeholder="e.g., 50000"
                className="w-full px-3 py-2.5 rounded-md border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Max Weight (g)
              </label>
              <input
                type="number"
                value={formData.maxWeightGrams}
                onChange={(e) =>
                  setFormData({ ...formData, maxWeightGrams: e.target.value })
                }
                placeholder="e.g., 1000"
                className="w-full px-3 py-2.5 rounded-md border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          {/* Platforms */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">
              Platforms
            </label>
            <div className="flex flex-wrap gap-2">
              {platforms.map((platform) => {
                const isSelected = selectedPlatforms.includes(platform.id);
                const Icon = platform.icon;
                return (
                  <button
                    key={platform.id}
                    type="button"
                    onClick={() => togglePlatform(platform.id)}
                    className={cn(
                      "inline-flex items-center gap-2 px-3 py-2 rounded-md border text-sm font-medium transition-colors",
                      isSelected
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-muted-foreground border-border hover:bg-muted",
                    )}
                  >
                    <Icon className="w-4 h-4" />
                    {platform.label}
                    {isSelected && <Check className="w-3.5 h-3.5" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Advanced: Scoring Weights */}
        <div className="bg-card border border-border rounded-lg shadow-sm overflow-hidden">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="w-full flex items-center justify-between px-6 py-4 hover:bg-muted/50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-muted-foreground" />
              <span className="font-medium text-foreground">
                Scoring Weights
              </span>
            </div>
            <span
              className={cn(
                "text-xs px-2 py-1 rounded-full",
                totalWeight === 100
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-amber-100 text-amber-700",
              )}
            >
              {totalWeight}%
            </span>
          </button>

          {showAdvanced && (
            <div className="px-6 pb-6 pt-2 border-t border-border space-y-4">
              <p className="text-sm text-muted-foreground">
                Adjust how much each factor contributes to the overall product
                score. Total must equal 100%.
              </p>

              {Object.entries(weights).map(([key, value]) => (
                <div key={key} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-foreground capitalize">
                      {key}
                    </label>
                    <span className="text-sm font-mono text-muted-foreground">
                      {value}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={value}
                    onChange={(e) =>
                      setWeights({
                        ...weights,
                        [key]: parseInt(e.target.value),
                      })
                    }
                    className="w-full h-2 rounded-lg appearance-none bg-muted accent-primary cursor-pointer"
                  />
                </div>
              ))}

              {totalWeight !== 100 && (
                <p className="text-sm text-amber-600">
                  Total weight is {totalWeight}%. Adjust to reach 100%.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Submit */}
        <div className="flex items-center justify-end gap-3">
          <Link
            href="/dashboard/research"
            className="px-4 py-2.5 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={
              loading || !formData.keyword.trim() || totalWeight !== 100
            }
            className={cn(
              "inline-flex items-center gap-2 px-6 py-2.5 rounded-md text-sm font-medium transition-colors",
              loading || !formData.keyword.trim() || totalWeight !== 100
                ? "bg-muted text-muted-foreground cursor-not-allowed"
                : "bg-primary text-primary-foreground hover:bg-primary/90",
            )}
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Researching...
              </>
            ) : (
              <>
                <Search className="w-4 h-4" />
                Start Research
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
