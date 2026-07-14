"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  getScoreColor,
  getVerdictStyle,
  formatNgn,
  formatDate,
} from "@/lib/utils";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  Loader2,
  AlertCircle,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Package,
  User,
  Weight,
  Clock,
  ThumbsUp,
  ThumbsDown,
  Minus,
} from "lucide-react";

interface ResearchSession {
  _id: string;
  query: {
    keyword: string;
    category?: string;
    maxPrice?: number;
    maxWeightGrams?: number;
    platforms: string[];
  };
  status: string;
  createdAt: string;
  completedAt?: string;
  analysis: Array<{
    listingId: string;
    scores: {
      demand: { value: number; explanation: string };
      competition: { value: number; explanation: string };
      profit: { value: number; explanation: string };
      shipping: { value: number; explanation: string };
      supplier: { value: number; explanation: string };
    };
    overallScore: number;
  }>;
  recommendation: Array<{
    listingId: string;
    verdict: "BUY" | "WATCH" | "AVOID";
    confidence: number;
    reasoning: string;
    evidenceSummary: string[];
  }>;
  userDecision?: "accepted" | "rejected" | "pending";
}

export default function ResearchDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [session, setSession] = useState<ResearchSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [decisionLoading, setDecisionLoading] = useState(false);

  useEffect(() => {
    fetchSession();
  }, [id]);

  async function fetchSession() {
    try {
      const res = await fetch(`/api/research/${id}`);
      if (!res.ok) throw new Error("Failed to fetch research session");
      const data = await res.json();
      setSession(data.session);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  async function submitDecision(decision: "accepted" | "rejected") {
    setDecisionLoading(true);
    try {
      const res = await fetch(`/api/research/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userDecision: decision }),
      });
      if (!res.ok) throw new Error("Failed to update decision");
      await fetchSession();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setDecisionLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <AlertCircle className="w-10 h-10 text-danger" />
        <p className="text-muted-foreground">{error || "Session not found"}</p>
        <Link
          href="/dashboard/research"
          className="text-sm text-primary hover:underline"
        >
          Back to research
        </Link>
      </div>
    );
  }

  const topAnalysis = session.analysis[0];
  const topRecommendation = session.recommendation[0];

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard/research"
          className="p-2 rounded-md hover:bg-muted transition-colors text-muted-foreground"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-foreground capitalize">
            {session.query.keyword}
          </h1>
          <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {formatDate(session.createdAt)}
            </span>
            <span>•</span>
            <span className="capitalize">
              {session.query.category || "general"}
            </span>
            <span>•</span>
            <span>{session.query.platforms.join(", ")}</span>
          </div>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border",
            session.status === "completed"
              ? "bg-emerald-100 text-emerald-700 border-emerald-200"
              : session.status === "running"
                ? "bg-blue-100 text-blue-700 border-blue-200"
                : "bg-red-100 text-red-700 border-red-200",
          )}
        >
          {session.status === "running" ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : session.status === "completed" ? (
            <CheckCircle2 className="w-3.5 h-3.5" />
          ) : (
            <XCircle className="w-3.5 h-3.5" />
          )}
          {session.status.charAt(0).toUpperCase() + session.status.slice(1)}
        </span>
      </div>

      {/* Top Result Card */}
      {topRecommendation && topAnalysis && (
        <div className="bg-card border border-border rounded-lg shadow-sm overflow-hidden">
          <div
            className={cn(
              "px-6 py-4 border-b border-border",
              topRecommendation.verdict === "BUY"
                ? "bg-emerald-50/50"
                : topRecommendation.verdict === "WATCH"
                  ? "bg-amber-50/50"
                  : "bg-red-50/50",
            )}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">AI Verdict</p>
                <div className="flex items-center gap-3 mt-1">
                  <span
                    className={cn(
                      "text-2xl font-bold",
                      topRecommendation.verdict === "BUY"
                        ? "text-emerald-700"
                        : topRecommendation.verdict === "WATCH"
                          ? "text-amber-700"
                          : "text-red-700",
                    )}
                  >
                    {topRecommendation.verdict}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {Math.round(topRecommendation.confidence * 100)}% confidence
                  </span>
                </div>
              </div>
              <span
                className={cn(
                  "inline-flex items-center px-4 py-2 rounded-lg text-lg font-bold border",
                  getScoreColor(topAnalysis.overallScore),
                )}
              >
                {topAnalysis.overallScore}
              </span>
            </div>
          </div>

          <div className="p-6 space-y-4">
            <p className="text-foreground leading-relaxed">
              {topRecommendation.reasoning}
            </p>

            {/* Evidence */}
            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">Evidence</p>
              <ul className="space-y-1.5">
                {topRecommendation.evidenceSummary.map((item, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-sm text-muted-foreground"
                  >
                    <TrendingUp className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Score Breakdown */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-4 border-t border-border">
              {Object.entries(topAnalysis.scores).map(([key, score]) => (
                <div key={key} className="text-center">
                  <div
                    className={cn(
                      "inline-flex items-center justify-center w-12 h-12 rounded-full text-sm font-bold border",
                      getScoreColor(score.value),
                    )}
                  >
                    {score.value}
                  </div>
                  <p className="text-xs text-muted-foreground capitalize mt-1.5">
                    {key}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* User Decision */}
      {session.status === "completed" && !session.userDecision && (
        <div className="bg-card border border-border rounded-lg p-6">
          <p className="font-medium text-foreground mb-4">Your Decision</p>
          <div className="flex items-center gap-3">
            <button
              onClick={() => submitDecision("accepted")}
              disabled={decisionLoading}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-md text-sm font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50"
            >
              <ThumbsUp className="w-4 h-4" />
              Accept & Save
            </button>
            <button
              onClick={() => submitDecision("rejected")}
              disabled={decisionLoading}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-red-600 text-white rounded-md text-sm font-medium hover:bg-red-700 transition-colors disabled:opacity-50"
            >
              <ThumbsDown className="w-4 h-4" />
              Reject
            </button>
          </div>
        </div>
      )}

      {session.userDecision && (
        <div
          className={cn(
            "rounded-lg p-4 border",
            session.userDecision === "accepted"
              ? "bg-emerald-50 border-emerald-200"
              : "bg-red-50 border-red-200",
          )}
        >
          <div className="flex items-center gap-2">
            {session.userDecision === "accepted" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            ) : (
              <XCircle className="w-5 h-5 text-red-600" />
            )}
            <p
              className={cn(
                "font-medium",
                session.userDecision === "accepted"
                  ? "text-emerald-700"
                  : "text-red-700",
              )}
            >
              You {session.userDecision} this recommendation
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
