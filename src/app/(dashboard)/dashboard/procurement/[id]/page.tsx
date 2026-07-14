"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { formatNgn, formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  Loader2,
  AlertCircle,
  ShoppingCart,
  Package,
  Truck,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Camera,
} from "lucide-react";
import { ProcurementTimeline } from "@/components/dashboard/ProcurementTimeline";

interface ProcurementOrder {
  _id: string;
  productId: string;
  method: "direct" | "agent";
  agentId?: string;
  productUrl: string;
  quantity: number;
  variant?: string;
  maxPricePerUnit?: number;
  status: string;
  statusHistory: Array<{
    status: string;
    note: string;
    changedAt: string;
  }>;
  quoteBreakdown?: {
    productCost: number;
    agentFee: number;
    shippingEstimate: number;
    total: number;
    currency: string;
  };
  invoiceUrl?: string;
  inspectionPhotos?: string[];
  trackingNumber?: string;
  createdAt: string;
  updatedAt: string;
}

const statusActions: Record<
  string,
  { label: string; nextStatus: string; icon: React.ElementType }[]
> = {
  draft: [{ label: "Get Quote", nextStatus: "quoted", icon: FileText }],
  quoted: [{ label: "Approve", nextStatus: "approved", icon: CheckCircle2 }],
  approved: [{ label: "Mark Paid", nextStatus: "paid", icon: CheckCircle2 }],
  paid: [{ label: "Purchased", nextStatus: "purchased", icon: Package }],
  purchased: [{ label: "At Warehouse", nextStatus: "warehouse", icon: Truck }],
  warehouse: [{ label: "Inspected", nextStatus: "inspected", icon: Camera }],
  inspected: [
    { label: "Consolidated", nextStatus: "consolidated", icon: Package },
    { label: "Ship Direct", nextStatus: "shipped", icon: Truck },
  ],
  consolidated: [{ label: "Shipped", nextStatus: "shipped", icon: Truck }],
  shipped: [
    { label: "Customs Cleared", nextStatus: "customs", icon: CheckCircle2 },
  ],
  customs: [{ label: "Arrived", nextStatus: "arrived", icon: CheckCircle2 }],
};

export default function ProcurementDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [order, setOrder] = useState<ProcurementOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchOrder();
  }, [id]);

  async function fetchOrder() {
    try {
      const res = await fetch(`/api/procurement/${id}`);
      if (!res.ok) throw new Error("Failed to fetch order");
      const data = await res.json();
      setOrder(data.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  async function updateStatus(newStatus: string, note?: string) {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/procurement/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus, note }),
      });
      if (!res.ok) throw new Error("Failed to update status");
      await fetchOrder();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setActionLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <AlertCircle className="w-10 h-10 text-danger" />
        <p className="text-muted-foreground">{error || "Order not found"}</p>
        <Link
          href="/dashboard/procurement"
          className="text-sm text-primary hover:underline"
        >
          Back to procurement
        </Link>
      </div>
    );
  }

  const actions = statusActions[order.status] || [];
  const isComplete = order.status === "arrived" || order.status === "cancelled";

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/procurement"
            className="p-2 rounded-md hover:bg-muted transition-colors text-muted-foreground"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              Order #{order._id.slice(-6)}
            </h1>
            <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
              <span className="capitalize">{order.method}</span>
              <span>•</span>
              <span>{order.quantity} units</span>
              <span>•</span>
              <span>{formatDate(order.createdAt)}</span>
            </div>
          </div>
        </div>
        <a
          href={order.productUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-border bg-background text-sm text-muted-foreground hover:bg-muted transition-colors"
        >
          <ExternalLink className="w-4 h-4" />
          Source
        </a>
      </div>

      {/* Timeline */}
      <ProcurementTimeline
        currentStatus={order.status}
        history={order.statusHistory}
      />

      {/* Quote Breakdown */}
      {order.quoteBreakdown && (
        <div className="bg-card border border-border rounded-lg p-6">
          <h2 className="font-semibold text-foreground flex items-center gap-2 mb-4">
            <ShoppingCart className="w-4 h-4 text-primary" />
            Quote Breakdown
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-muted-foreground uppercase">
                Product Cost
              </p>
              <p className="text-lg font-semibold text-foreground mt-0.5">
                {formatNgn(order.quoteBreakdown.productCost)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase">
                Agent Fee
              </p>
              <p className="text-lg font-semibold text-foreground mt-0.5">
                {formatNgn(order.quoteBreakdown.agentFee)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase">
                Shipping
              </p>
              <p className="text-lg font-semibold text-foreground mt-0.5">
                {formatNgn(order.quoteBreakdown.shippingEstimate)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase">Total</p>
              <p className="text-lg font-bold text-primary mt-0.5">
                {formatNgn(order.quoteBreakdown.total)}
              </p>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-border">
            <p className="text-sm text-muted-foreground">
              Per unit:{" "}
              {formatNgn(
                Math.round(order.quoteBreakdown.total / order.quantity),
              )}
            </p>
          </div>
        </div>
      )}

      {/* Tracking */}
      {order.trackingNumber && (
        <div className="bg-card border border-border rounded-lg p-6">
          <h2 className="font-semibold text-foreground flex items-center gap-2 mb-2">
            <Truck className="w-4 h-4 text-primary" />
            Tracking
          </h2>
          <p className="font-mono text-lg text-primary bg-primary/5 inline-block px-3 py-1.5 rounded">
            {order.trackingNumber}
          </p>
        </div>
      )}

      {/* Inspection Photos */}
      {order.inspectionPhotos && order.inspectionPhotos.length > 0 && (
        <div className="bg-card border border-border rounded-lg p-6">
          <h2 className="font-semibold text-foreground flex items-center gap-2 mb-4">
            <Camera className="w-4 h-4 text-primary" />
            Inspection Photos
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {order.inspectionPhotos.map((url, i) => (
              <a
                key={i}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="aspect-square rounded-lg bg-muted flex items-center justify-center hover:bg-muted/80 transition-colors"
              >
                <Camera className="w-6 h-6 text-muted-foreground/50" />
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Invoice */}
      {order.invoiceUrl && (
        <div className="bg-card border border-border rounded-lg p-6">
          <h2 className="font-semibold text-foreground flex items-center gap-2 mb-2">
            <FileText className="w-4 h-4 text-primary" />
            Invoice
          </h2>
          <a
            href={order.invoiceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
          >
            <ExternalLink className="w-4 h-4" />
            View Invoice
          </a>
        </div>
      )}

      {/* Action Buttons */}
      {!isComplete && actions.length > 0 && (
        <div className="bg-card border border-border rounded-lg p-6">
          <p className="text-sm font-medium text-foreground mb-3">
            Update Status
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {actions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.nextStatus}
                  onClick={() => updateStatus(action.nextStatus, action.label)}
                  disabled={actionLoading}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
                >
                  {actionLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Icon className="w-4 h-4" />
                  )}
                  {action.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Cancel (only if draft/quoted/approved) */}
      {["draft", "quoted", "approved"].includes(order.status) && (
        <button
          onClick={() => updateStatus("cancelled", "Cancelled by user")}
          disabled={actionLoading}
          className="text-sm text-red-600 hover:text-red-700 transition-colors"
        >
          Cancel Order
        </button>
      )}
    </div>
  );
}
