"use client";

import { useEffect, useState } from "react";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import {
  BookOpen,
  Search,
  Plus,
  Loader2,
  AlertCircle,
  ThumbsUp,
  ThumbsDown,
  Lightbulb,
  MessageSquare,
  X,
} from "lucide-react";

interface KnowledgeEntry {
  _id: string;
  type: "rejection" | "lesson" | "win" | "supplier_note";
  question: string;
  answer: string;
  tags: string[];
  productId?: string;
  supplierId?: string;
  createdAt: string;
}

const typeConfig = {
  rejection: {
    label: "Rejection",
    icon: ThumbsDown,
    className: "bg-red-100 text-red-700 border-red-200",
  },
  lesson: {
    label: "Lesson",
    icon: Lightbulb,
    className: "bg-blue-100 text-blue-700 border-blue-200",
  },
  win: {
    label: "Win",
    icon: ThumbsUp,
    className: "bg-emerald-100 text-emerald-700 border-emerald-200",
  },
  supplier_note: {
    label: "Supplier Note",
    icon: MessageSquare,
    className: "bg-amber-100 text-amber-700 border-amber-200",
  },
};

export default function KnowledgePage() {
  const [entries, setEntries] = useState<KnowledgeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filterType, setFilterType] = useState<string>("");
  const [showAddModal, setShowAddModal] = useState(false);

  useEffect(() => {
    fetchEntries();
  }, [query, filterType]);

  async function fetchEntries() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query) params.set("q", query);
      if (filterType) params.set("type", filterType);

      const res = await fetch(`/api/knowledge?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch knowledge base");
      const data = await res.json();
      setEntries(data.results || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  async function addEntry(data: {
    type: string;
    question: string;
    answer: string;
    tags: string[];
  }) {
    try {
      const res = await fetch("/api/knowledge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "save", ...data }),
      });
      if (!res.ok) throw new Error("Failed to save");
      setShowAddModal(false);
      fetchEntries();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Knowledge Base</h1>
          <p className="text-muted-foreground mt-1">
            Lessons learned, wins, and rejection reasons.
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Entry
        </button>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search knowledge base..."
            className="w-full pl-9 pr-4 py-2 rounded-md border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div className="flex items-center gap-2">
          {Object.entries(typeConfig).map(([key, config]) => (
            <button
              key={key}
              onClick={() => setFilterType(filterType === key ? "" : key)}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-2 rounded-md border text-xs font-medium transition-colors",
                filterType === key
                  ? config.className
                  : "bg-background text-muted-foreground border-border hover:bg-muted",
              )}
            >
              <config.icon className="w-3.5 h-3.5" />
              {config.label}
            </button>
          ))}
        </div>
      </div>

      {/* Entries */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center h-64 gap-3">
          <AlertCircle className="w-10 h-10 text-danger" />
          <p className="text-muted-foreground">{error}</p>
        </div>
      ) : entries.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 gap-3 text-center">
          <BookOpen className="w-12 h-12 text-muted-foreground/30" />
          <p className="text-muted-foreground">No entries found.</p>
          <p className="text-sm text-muted-foreground/60">
            {query || filterType
              ? "Try adjusting your search or filters."
              : "Start by adding your first lesson or rejection reason."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => {
            const config = typeConfig[entry.type];
            const Icon = config.icon;
            return (
              <div
                key={entry._id}
                className="bg-card border border-border rounded-lg p-5 hover:border-primary/20 transition-colors"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium border",
                          config.className,
                        )}
                      >
                        <Icon className="w-3 h-3" />
                        {config.label}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatDate(entry.createdAt)}
                      </span>
                    </div>
                    <p className="font-medium text-foreground">
                      {entry.question}
                    </p>
                    <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                      {entry.answer}
                    </p>
                    {entry.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {entry.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-0.5 rounded-full bg-muted text-xs text-muted-foreground"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Modal */}
      {showAddModal && (
        <AddEntryModal
          onClose={() => setShowAddModal(false)}
          onSubmit={addEntry}
        />
      )}
    </div>
  );
}

function AddEntryModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (data: any) => void;
}) {
  const [type, setType] = useState("lesson");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [tags, setTags] = useState("");

  return (
    <div
      className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-card border border-border rounded-lg shadow-xl p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-foreground">Add Knowledge Entry</h3>
          <button
            onClick={onClose}
            className="p-1 rounded-md hover:bg-muted transition-colors"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-sm font-medium text-foreground">Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full mt-1 px-3 py-2 rounded-md border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="lesson">Lesson</option>
              <option value="win">Win</option>
              <option value="rejection">Rejection</option>
              <option value="supplier_note">Supplier Note</option>
            </select>
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">
              Question / Topic
            </label>
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g., Why did we reject blenders?"
              className="w-full mt-1 px-3 py-2 rounded-md border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">
              Answer / Notes
            </label>
            <textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="What did you learn?"
              rows={4}
              className="w-full mt-1 px-3 py-2 rounded-md border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">
              Tags (comma separated)
            </label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="blender, kitchen, margin"
              className="w-full mt-1 px-3 py-2 rounded-md border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-md text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() =>
              onSubmit({
                type,
                question,
                answer,
                tags: tags
                  .split(",")
                  .map((t) => t.trim())
                  .filter(Boolean),
              })
            }
            disabled={!question.trim() || !answer.trim()}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            Save Entry
          </button>
        </div>
      </div>
    </div>
  );
}
