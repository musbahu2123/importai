import { cn } from "@/lib/utils";
import {
  Package,
  FileText,
  CheckCircle2,
  CreditCard,
  ShoppingBag,
  Warehouse,
  Camera,
  Layers,
  Truck,
  Shield,
  Home,
  XCircle,
  Clock,
} from "lucide-react";

const timelineSteps = [
  { status: "draft", label: "Draft", icon: FileText },
  { status: "quoted", label: "Quoted", icon: CheckCircle2 },
  { status: "approved", label: "Approved", icon: CheckCircle2 },
  { status: "paid", label: "Paid", icon: CreditCard },
  { status: "purchased", label: "Purchased", icon: ShoppingBag },
  { status: "warehouse", label: "Warehouse", icon: Warehouse },
  { status: "inspected", label: "Inspected", icon: Camera },
  { status: "consolidated", label: "Consolidated", icon: Layers },
  { status: "shipped", label: "Shipped", icon: Truck },
  { status: "customs", label: "Customs", icon: Shield },
  { status: "arrived", label: "Arrived", icon: Home },
];

interface TimelineProps {
  currentStatus: string;
  history: Array<{
    status: string;
    note: string;
    changedAt: string;
  }>;
}

export function ProcurementTimeline({ currentStatus, history }: TimelineProps) {
  const isCancelled = currentStatus === "cancelled";
  const currentIndex = timelineSteps.findIndex(
    (s) => s.status === currentStatus,
  );

  return (
    <div className="bg-card border border-border rounded-lg p-6">
      <h2 className="font-semibold text-foreground mb-6">Order Timeline</h2>

      {isCancelled ? (
        <div className="flex items-center gap-3 p-4 rounded-lg bg-red-50 border border-red-200">
          <XCircle className="w-6 h-6 text-red-600" />
          <div>
            <p className="font-medium text-red-800">Order Cancelled</p>
            <p className="text-sm text-red-600">
              {history.find((h) => h.status === "cancelled")?.note ||
                "No reason provided"}
            </p>
          </div>
        </div>
      ) : (
        <div className="relative">
          {/* Progress bar */}
          <div className="absolute top-5 left-0 right-0 h-0.5 bg-border hidden sm:block">
            <div
              className="h-full bg-primary transition-all duration-500"
              style={{
                width: `${Math.max(0, (currentIndex / (timelineSteps.length - 1)) * 100)}%`,
              }}
            />
          </div>

          {/* Steps */}
          <div className="grid grid-cols-2 sm:flex sm:justify-between gap-4 sm:gap-0">
            {timelineSteps.map((step, index) => {
              const Icon = step.icon;
              const isCompleted = index <= currentIndex;
              const isCurrent = index === currentIndex;

              return (
                <div
                  key={step.status}
                  className={cn(
                    "flex flex-col items-center gap-2 relative",
                    index >= 6 && "hidden sm:flex", // Hide later steps on mobile, show on sm+
                  )}
                >
                  {/* Icon circle */}
                  <div
                    className={cn(
                      "w-10 h-10 rounded-full flex items-center justify-center border-2 z-10 transition-colors duration-300",
                      isCurrent
                        ? "bg-primary border-primary text-primary-foreground ring-4 ring-primary/20"
                        : isCompleted
                          ? "bg-primary border-primary text-primary-foreground"
                          : "bg-card border-border text-muted-foreground",
                    )}
                  >
                    <Icon className="w-4 h-4" />
                  </div>

                  {/* Label */}
                  <div className="text-center hidden sm:block">
                    <p
                      className={cn(
                        "text-xs font-medium",
                        isCompleted
                          ? "text-foreground"
                          : "text-muted-foreground",
                      )}
                    >
                      {step.label}
                    </p>
                    {isCurrent && (
                      <p className="text-xs text-primary mt-0.5">Current</p>
                    )}
                  </div>

                  {/* Mobile label (below icon) */}
                  <div className="sm:hidden text-center">
                    <p
                      className={cn(
                        "text-xs font-medium",
                        isCompleted
                          ? "text-foreground"
                          : "text-muted-foreground",
                      )}
                    >
                      {step.label}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* History log */}
      {history.length > 0 && (
        <div className="mt-6 pt-6 border-t border-border space-y-3">
          {history.map((entry, i) => (
            <div key={i} className="flex items-start gap-3 text-sm">
              <Clock className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-foreground">
                  <span className="font-medium capitalize">{entry.status}</span>
                  {entry.note && (
                    <span className="text-muted-foreground">
                      {" "}
                      — {entry.note}
                    </span>
                  )}
                </p>
                <p className="text-xs text-muted-foreground">
                  {new Date(entry.changedAt).toLocaleString("en-NG")}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
