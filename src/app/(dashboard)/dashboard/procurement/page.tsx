import Link from "next/link";
import { getStatusStyle, formatNgn, formatDate } from "@/lib/utils";
import {
  ShoppingCart,
  Plus,
  Search,
  Filter,
  ArrowRight,
  Truck,
  Clock,
  CheckCircle2,
  AlertCircle,
  Package,
} from "lucide-react";
import { cn } from "@/lib/utils";

// Mock data — replace with API call to GET /api/procurement
const orders = [
  {
    id: "po_001",
    productId: "p_003",
    productTitle: "LED Makeup Mirror with Stand",
    method: "agent",
    agentName: "ChinaDojo",
    quantity: 50,
    status: "shipped",
    quoteBreakdown: {
      productCost: 90000,
      agentFee: 9000,
      shippingEstimate: 45000,
      total: 144000,
      currency: "NGN",
    },
    trackingNumber: "CJD-7843291",
    createdAt: "2026-07-01T10:00:00Z",
    updatedAt: "2026-07-10T14:30:00Z",
  },
  {
    id: "po_002",
    productId: "p_001",
    productTitle: "360° Rotating Car Phone Holder",
    method: "direct",
    agentName: null,
    quantity: 100,
    status: "quoted",
    quoteBreakdown: {
      productCost: 210000,
      agentFee: 0,
      shippingEstimate: 85000,
      total: 295000,
      currency: "NGN",
    },
    trackingNumber: null,
    createdAt: "2026-07-08T09:15:00Z",
    updatedAt: "2026-07-09T11:20:00Z",
  },
  {
    id: "po_003",
    productId: "p_004",
    productTitle: "Wireless Bluetooth Earbuds",
    method: "agent",
    agentName: "SkyJet Logistics",
    quantity: 200,
    status: "warehouse",
    quoteBreakdown: {
      productCost: 840000,
      agentFee: 42000,
      shippingEstimate: 120000,
      total: 1002000,
      currency: "NGN",
    },
    trackingNumber: null,
    createdAt: "2026-06-25T08:00:00Z",
    updatedAt: "2026-07-05T16:45:00Z",
  },
  {
    id: "po_004",
    productId: "p_006",
    productTitle: "Silicone Kitchen Utensil Set",
    method: "direct",
    agentName: null,
    quantity: 75,
    status: "draft",
    quoteBreakdown: null,
    trackingNumber: null,
    createdAt: "2026-07-13T11:00:00Z",
    updatedAt: "2026-07-13T11:00:00Z",
  },
  {
    id: "po_005",
    productId: "p_002",
    productTitle: "Mini USB Kitchen Blender",
    method: "agent",
    agentName: "CavaMall",
    quantity: 30,
    status: "cancelled",
    quoteBreakdown: {
      productCost: 105000,
      agentFee: 10500,
      shippingEstimate: 35000,
      total: 150500,
      currency: "NGN",
    },
    trackingNumber: null,
    createdAt: "2026-07-02T14:00:00Z",
    updatedAt: "2026-07-03T09:30:00Z",
  },
];

const statusIcons: Record<string, React.ElementType> = {
  draft: Package,
  quoted: Clock,
  approved: CheckCircle2,
  paid: CheckCircle2,
  purchased: Package,
  warehouse: Truck,
  inspected: CheckCircle2,
  consolidated: Package,
  shipped: Truck,
  customs: AlertCircle,
  arrived: CheckCircle2,
  cancelled: AlertCircle,
};

export default function ProcurementPage() {
  const activeOrders = orders.filter(
    (o) => o.status !== "cancelled" && o.status !== "arrived",
  );
  const completedOrders = orders.filter((o) => o.status === "arrived");
  const cancelledOrders = orders.filter((o) => o.status === "cancelled");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Procurement</h1>
          <p className="text-muted-foreground mt-1">
            {activeOrders.length} active, {completedOrders.length} completed,{" "}
            {cancelledOrders.length} cancelled
          </p>
        </div>
        <Link
          href="/dashboard/procurement/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Order
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">
            Total Invested
          </p>
          <p className="text-xl font-bold text-foreground mt-1">
            {formatNgn(
              orders
                .filter((o) => o.status !== "cancelled" && o.quoteBreakdown)
                .reduce((sum, o) => sum + (o.quoteBreakdown?.total || 0), 0),
            )}
          </p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">
            Active Orders
          </p>
          <p className="text-xl font-bold text-foreground mt-1">
            {activeOrders.length}
          </p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">
            In Transit
          </p>
          <p className="text-xl font-bold text-foreground mt-1">
            {
              orders.filter(
                (o) => o.status === "shipped" || o.status === "customs",
              ).length
            }
          </p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">
            Arrived
          </p>
          <p className="text-xl font-bold text-foreground mt-1">
            {completedOrders.length}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search orders..."
            className="w-full pl-9 pr-4 py-2 rounded-md border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <button className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-border bg-background text-sm text-muted-foreground hover:bg-muted transition-colors">
          <Filter className="w-4 h-4" />
          Status
        </button>
      </div>

      {/* Orders Table */}
      <div className="bg-card border border-border rounded-lg shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left font-medium text-muted-foreground px-5 py-3">
                  Product
                </th>
                <th className="text-left font-medium text-muted-foreground px-5 py-3">
                  Method
                </th>
                <th className="text-left font-medium text-muted-foreground px-5 py-3">
                  Qty
                </th>
                <th className="text-left font-medium text-muted-foreground px-5 py-3">
                  Status
                </th>
                <th className="text-left font-medium text-muted-foreground px-5 py-3">
                  Total
                </th>
                <th className="text-left font-medium text-muted-foreground px-5 py-3">
                  Tracking
                </th>
                <th className="text-right font-medium text-muted-foreground px-5 py-3">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {orders.map((order) => {
                const StatusIcon = statusIcons[order.status] || Package;
                const statusClass = getStatusStyle(order.status);

                return (
                  <tr
                    key={order.id}
                    className="hover:bg-muted/30 transition-colors"
                  >
                    <td className="px-5 py-4">
                      <div>
                        <p className="font-medium text-foreground">
                          {order.productTitle}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {order.method === "agent"
                            ? `via ${order.agentName}`
                            : "Direct"}
                        </p>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={cn(
                          "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border",
                          order.method === "agent"
                            ? "bg-purple-100 text-purple-700 border-purple-200"
                            : "bg-blue-100 text-blue-700 border-blue-200",
                        )}
                      >
                        {order.method}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-foreground font-medium">
                      {order.quantity}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border",
                          statusClass,
                        )}
                      >
                        <StatusIcon className="w-3.5 h-3.5" />
                        {order.status.charAt(0).toUpperCase() +
                          order.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {order.quoteBreakdown ? (
                        <div>
                          <p className="font-medium text-foreground">
                            {formatNgn(order.quoteBreakdown.total)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatNgn(
                              Math.round(
                                order.quoteBreakdown.total / order.quantity,
                              ),
                            )}
                            /unit
                          </p>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {order.trackingNumber ? (
                        <span className="text-xs font-mono text-primary bg-primary/5 px-2 py-1 rounded">
                          {order.trackingNumber}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        href={`/dashboard/procurement/${order.id}`}
                        className="inline-flex items-center gap-1 text-sm text-primary hover:text-primary/80 font-medium transition-colors"
                      >
                        View
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
