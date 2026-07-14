import { cn } from "@/lib/utils";

interface ScoreBadgeProps {
  score: number;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  className?: string;
}

function getScoreColorClass(score: number): string {
  if (score >= 90) return "bg-emerald-100 text-emerald-800 border-emerald-300";
  if (score >= 80) return "bg-green-100 text-green-800 border-green-300";
  if (score >= 70) return "bg-blue-100 text-blue-800 border-blue-300";
  if (score >= 60) return "bg-amber-100 text-amber-800 border-amber-300";
  return "bg-red-100 text-red-800 border-red-300";
}

function getScoreLabel(score: number): string {
  if (score >= 90) return "Excellent";
  if (score >= 80) return "Great";
  if (score >= 70) return "Good";
  if (score >= 60) return "Fair";
  return "Poor";
}

const sizeClasses = {
  sm: "text-xs px-2 py-0.5",
  md: "text-sm px-2.5 py-1",
  lg: "text-base px-3 py-1.5",
};

export function ScoreBadge({
  score,
  size = "md",
  showLabel = false,
  className,
}: ScoreBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-medium border",
        getScoreColorClass(score),
        sizeClasses[size],
        className,
      )}
    >
      {score}
      {showLabel && <span className="opacity-70">{getScoreLabel(score)}</span>}
    </span>
  );
}

// Verdict badge
interface VerdictBadgeProps {
  verdict: "BUY" | "WATCH" | "AVOID";
  size?: "sm" | "md" | "lg";
  className?: string;
}

const verdictConfig = {
  BUY: {
    label: "BUY",
    className: "bg-emerald-100 text-emerald-800 border-emerald-300",
  },
  WATCH: {
    label: "WATCH",
    className: "bg-amber-100 text-amber-800 border-amber-300",
  },
  AVOID: {
    label: "AVOID",
    className: "bg-red-100 text-red-800 border-red-300",
  },
};

export function VerdictBadge({
  verdict,
  size = "md",
  className,
}: VerdictBadgeProps) {
  const config = verdictConfig[verdict];

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full font-semibold border",
        config.className,
        sizeClasses[size],
        className,
      )}
    >
      {config.label}
    </span>
  );
}

// Status badge for procurement
interface StatusBadgeProps {
  status: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const statusConfig: Record<string, string> = {
  draft: "bg-gray-100 text-gray-700 border-gray-300",
  quoted: "bg-blue-100 text-blue-700 border-blue-300",
  approved: "bg-indigo-100 text-indigo-700 border-indigo-300",
  paid: "bg-purple-100 text-purple-700 border-purple-300",
  purchased: "bg-sky-100 text-sky-700 border-sky-300",
  warehouse: "bg-cyan-100 text-cyan-700 border-cyan-300",
  inspected: "bg-teal-100 text-teal-700 border-teal-300",
  consolidated: "bg-violet-100 text-violet-700 border-violet-300",
  shipped: "bg-blue-100 text-blue-700 border-blue-300",
  customs: "bg-orange-100 text-orange-700 border-orange-300",
  arrived: "bg-emerald-100 text-emerald-700 border-emerald-300",
  cancelled: "bg-red-100 text-red-700 border-red-300",
};

export function StatusBadge({
  status,
  size = "md",
  className,
}: StatusBadgeProps) {
  const config = statusConfig[status] || statusConfig.draft;

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full font-medium border capitalize",
        config,
        sizeClasses[size],
        className,
      )}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}
