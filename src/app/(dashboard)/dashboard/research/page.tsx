import Link from "next/link";
import {
  getVerdictStyle,
  getScoreColor,
  formatDate,
  formatRelativeTime,
} from "@/lib/utils";
import {
  Search,
  Plus,
  ArrowRight,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  Filter,
} from "lucide-react";
import { cn } from "@/lib/utils";

// Mock data — replace with API call to GET /api/research
const researchSessions = [
  {
    id: "rs_001",
    keyword: "car phone holder",
    category: "car-accessories",
    platforms: ["1688"],
    status: "completed",
    productsFound: 12,
    topScore: 87,
    topVerdict: "BUY" as const,
    createdAt: "2026-07-12T10:30:00Z",
    completedAt: "2026-07-12T10:35:00Z",
    userDecision: "accepted",
  },
  {
    id: "rs_002",
    keyword: "kitchen blender",
    category: "kitchen",
    platforms: ["1688"],
    status: "completed",
    productsFound: 8,
    topScore: 64,
    topVerdict: "WATCH" as const,
    createdAt: "2026-07-11T14:20:00Z",
    completedAt: "2026-07-11T14:26:00Z",
    userDecision: "rejected",
  },
  {
    id: "rs_003",
    keyword: "beauty tool set",
    category: "beauty",
    platforms: ["1688", "jumia"],
    status: "running",
    productsFound: 0,
    topScore: null,
    topVerdict: null,
    createdAt: "2026-07-13T09:00:00Z",
    completedAt: null,
    userDecision: null,
  },
  {
    id: "rs_004",
    keyword: "smart watch band",
    category: "phone-accessories",
    platforms: ["1688"],
    status: "completed",
    productsFound: 15,
    topScore: 92,
    topVerdict: "BUY" as const,
    createdAt: "2026-07-10T08:15:00Z",
    completedAt: "2026-07-10T08:22:00Z",
    userDecision: "accepted",
  },
  {
    id: "rs_005",
    keyword: "home organizer",
    category: "home-gadgets",
    platforms: ["1688"],
    status: "failed",
    productsFound: 0,
    topScore: null,
    topVerdict: null,
    createdAt: "2026-07-09T16:00:00Z",
    completedAt: "2026-07-09T16:01:00Z",
    userDecision: null,
  },
];

const statusConfig = {
  running: {
    label: "Running",
    icon: Loader2,
    className: "text-blue-600 bg-blue-50 border-blue-200",
    iconClass: "animate-spin",
  },
  completed: {
    label: "Completed",
    icon: CheckCircle2,
    className: "text-emerald-600 bg-emerald-50 border-emerald-200",
    iconClass: "",
  },
  failed: {
    label: "Failed",
    icon: XCircle,
    className: "text-red-600 bg-red-50 border-red-200",
    iconClass: "",
  },
};

export default function ResearchPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Research</h1>
          <p className="text-muted-foreground mt-1">
            Browse and manage your product research sessions.
          </p>
        </div>
        <Link
          href="/dashboard/research/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Research
        </Link>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by keyword..."
            className="w-full pl-9 pr-4 py-2 rounded-md border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <button className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-border bg-background text-sm text-muted-foreground hover:bg-muted transition-colors">
          <Filter className="w-4 h-4" />
          Filter
        </button>
      </div>

      {/* Sessions Table */}
      <div className="bg-card border border-border rounded-lg shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left font-medium text-muted-foreground px-5 py-3">
                  Keyword
                </th>
                <th className="text-left font-medium text-muted-foreground px-5 py-3">
                  Status
                </th>
                <th className="text-left font-medium text-muted-foreground px-5 py-3">
                  Results
                </th>
                <th className="text-left font-medium text-muted-foreground px-5 py-3">
                  Top Score
                </th>
                <th className="text-left font-medium text-muted-foreground px-5 py-3">
                  Verdict
                </th>
                <th className="text-left font-medium text-muted-foreground px-5 py-3">
                  Date
                </th>
                <th className="text-right font-medium text-muted-foreground px-5 py-3">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {researchSessions.map((session) => {
                const status = statusConfig[session.status];
                const StatusIcon = status.icon;
                const verdictStyle = session.topVerdict
                  ? getVerdictStyle(session.topVerdict)
                  : null;

                return (
                  <tr
                    key={session.id}
                    className="hover:bg-muted/30 transition-colors"
                  >
                    <td className="px-5 py-4">
                      <div>
                        <p className="font-medium text-foreground">
                          {session.keyword}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {session.category} • {session.platforms.join(", ")}
                        </p>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border",
                          status.className,
                        )}
                      >
                        <StatusIcon
                          className={cn("w-3.5 h-3.5", status.iconClass)}
                        />
                        {status.label}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-muted-foreground">
                      {session.status === "running" ? (
                        <span className="flex items-center gap-1.5">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Scanning...
                        </span>
                      ) : (
                        `${session.productsFound} products`
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {session.topScore ? (
                        <span
                          className={cn(
                            "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border",
                            getScoreColor(session.topScore),
                          )}
                        >
                          {session.topScore}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {verdictStyle ? (
                        <span
                          className={cn(
                            "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border",
                            verdictStyle.className,
                          )}
                        >
                          {verdictStyle.label}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        {formatRelativeTime(session.createdAt)}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        href={`/dashboard/research/${session.id}`}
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
