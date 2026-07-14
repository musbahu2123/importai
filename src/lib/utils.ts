import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

// Tailwind class merger
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Format number as Nigerian Naira
export function formatNgn(amount: number): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

// Format number with commas
export function formatNumber(num: number): string {
  return new Intl.NumberFormat("en-NG").format(num);
}

// Format date relative
export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-NG", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(d);
}

// Format relative time
export function formatRelativeTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(d);
}

// Score badge color mapping
export function getScoreColor(score: number): string {
  if (score >= 90) return "text-emerald-700 bg-emerald-50 border-emerald-200";
  if (score >= 80) return "text-green-700 bg-green-50 border-green-200";
  if (score >= 70) return "text-blue-700 bg-blue-50 border-blue-200";
  if (score >= 60) return "text-amber-700 bg-amber-50 border-amber-200";
  return "text-red-700 bg-red-50 border-red-200";
}

// Verdict badge styles
export function getVerdictStyle(verdict: "BUY" | "WATCH" | "AVOID"): {
  label: string;
  className: string;
} {
  switch (verdict) {
    case "BUY":
      return {
        label: "BUY",
        className: "bg-emerald-100 text-emerald-800 border-emerald-300",
      };
    case "WATCH":
      return {
        label: "WATCH",
        className: "bg-amber-100 text-amber-800 border-amber-300",
      };
    case "AVOID":
      return {
        label: "AVOID",
        className: "bg-red-100 text-red-800 border-red-300",
      };
  }
}

// Status badge styles for procurement
export function getStatusStyle(status: string): string {
  const styles: Record<string, string> = {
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
  return styles[status] || "bg-gray-100 text-gray-700 border-gray-300";
}

// Truncate text
export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length) + "…";
}

// Generate initials from name
export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

// Slugify
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .substring(0, 60);
}

// Debounce
export function debounce<T extends (...args: any[]) => void>(
  fn: T,
  delay: number,
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}
