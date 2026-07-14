"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { formatNgn } from "@/lib/utils";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  Loader2,
  ShoppingCart,
  Package,
  Truck,
  User,
  Check,
  AlertCircle,
} from "lucide-react";

interface Product {
  _id: string;
  title: string;
  currentFacts: {
    bestPrice: number;
    bestPriceCurrency: string;
    topSupplier: string;
    weightGrams?: number;
  };
  listings: Array<{
    listingId: string;
    platform: string;
    isPrimary: boolean;
  }>;
}

interface ShippingCompany {
  _id: string;
  name: string;
  services: {
    procurement: boolean;
  };
}

export default function NewProcurementPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const productIdFromQuery = searchParams.get("productId");

  const [products, setProducts] = useState<Product[]>([]);
  const [agents, setAgents] = useState<ShippingCompany[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<string>(
    productIdFromQuery || "",
  );
  const [method, setMethod] = useState<"direct" | "agent">("agent");
  const [quantity, setQuantity] = useState("50");
  const [agentId, setAgentId] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [estimate, setEstimate] = useState<any>(null);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      const [productsRes, agentsRes] = await Promise.all([
        fetch("/api/products?status=saved"),
        fetch("/api/shipping?active=true"),
      ]);

      const productsData = productsRes.ok
        ? await productsRes.json()
        : { products: [] };
      const agentsData = agentsRes.ok
        ? await agentsRes.json()
        : { companies: [] };

      setProducts(productsData.products || []);
      setAgents(
        agentsData.companies?.filter(
          (c: ShippingCompany) => c.services.procurement,
        ) || [],
      );
    } catch (err) {
      setError("Failed to load data");
    } finally {
      setFetchLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProduct || !quantity) return;

    setLoading(true);
    try {
      const res = await fetch("/api/procurement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: selectedProduct,
          method,
          quantity: parseInt(quantity),
          agentId: method === "agent" ? agentId : undefined,
        }),
      });

      if (!res.ok) throw new Error("Failed to create order");
      const data = await res.json();
      router.push(`/dashboard/procurement/${data.order.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create order");
      setLoading(false);
    }
  }

  const selectedProductData = products.find((p) => p._id === selectedProduct);

  if (fetchLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard/procurement"
          className="p-2 rounded-md hover:bg-muted transition-colors text-muted-foreground"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            New Procurement Order
          </h1>
          <p className="text-muted-foreground mt-1">
            Create an order for a researched product.
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          <AlertCircle className="w-4 h-4" />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-card border border-border rounded-lg p-6 space-y-5">
          {/* Product Select */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">
              Product <span className="text-danger">*</span>
            </label>
            <select
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              required
              className="w-full px-3 py-2.5 rounded-md border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">Select a product...</option>
              {products.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.title} — {formatNgn(p.currentFacts.bestPrice)}
                </option>
              ))}
            </select>
          </div>

          {/* Product Preview */}
          {selectedProductData && (
            <div className="p-4 rounded-lg bg-muted/50 border border-border space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Supplier</span>
                <span className="text-sm font-medium text-foreground">
                  {selectedProductData.currentFacts.topSupplier}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  Unit Price
                </span>
                <span className="text-sm font-medium text-foreground">
                  {formatNgn(selectedProductData.currentFacts.bestPrice)}
                </span>
              </div>
              {selectedProductData.currentFacts.weightGrams && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Weight</span>
                  <span className="text-sm font-medium text-foreground">
                    {selectedProductData.currentFacts.weightGrams}g
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Method */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">
              Method
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMethod("agent")}
                className={cn(
                  "flex flex-col items-center gap-2 p-4 rounded-lg border text-sm font-medium transition-colors",
                  method === "agent"
                    ? "border-primary bg-primary/5 text-primary"
                    : "border-border bg-background text-muted-foreground hover:bg-muted",
                )}
              >
                <Truck className="w-5 h-5" />
                Via Agent
              </button>
              <button
                type="button"
                onClick={() => setMethod("direct")}
                className={cn(
                  "flex flex-col items-center gap-2 p-4 rounded-lg border text-sm font-medium transition-colors",
                  method === "direct"
                    ? "border-primary bg-primary/5 text-primary"
                    : "border-border bg-background text-muted-foreground hover:bg-muted",
                )}
              >
                <User className="w-5 h-5" />
                Direct
              </button>
            </div>
          </div>

          {/* Agent Select */}
          {method === "agent" && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Agent <span className="text-danger">*</span>
              </label>
              <select
                value={agentId}
                onChange={(e) => setAgentId(e.target.value)}
                required={method === "agent"}
                className="w-full px-3 py-2.5 rounded-md border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Select an agent...</option>
                {agents.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Quantity */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">
              Quantity <span className="text-danger">*</span>
            </label>
            <input
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
              className="w-full px-3 py-2.5 rounded-md border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center justify-end gap-3">
          <Link
            href="/dashboard/procurement"
            className="px-4 py-2.5 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={
              loading ||
              !selectedProduct ||
              !quantity ||
              (method === "agent" && !agentId)
            }
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <ShoppingCart className="w-4 h-4" />
                Create Order
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
