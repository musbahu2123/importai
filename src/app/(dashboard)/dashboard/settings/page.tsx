"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import {
  Settings,
  Ship,
  Search,
  SlidersHorizontal,
  Loader2,
  AlertCircle,
  Plus,
  Trash2,
  Check,
  X,
} from "lucide-react";

interface ShippingCompany {
  _id: string;
  name: string;
  slug: string;
  contact: {
    whatsapp: string;
    phone?: string;
    email?: string;
  };
  rates: {
    air?: {
      pricePerKg?: number;
      deliveryDays?: number;
    };
    sea?: {
      pricePerCbm?: number;
      deliveryDays?: number;
    };
  };
  services: {
    procurement: boolean;
    consolidation: boolean;
    inspection: boolean;
    customsClearing: boolean;
  };
  rating: number;
  isActive: boolean;
}

interface ResearchTemplate {
  _id: string;
  name: string;
  query: {
    keyword: string;
    category?: string;
    platforms: string[];
  };
  weights: {
    demand: number;
    competition: number;
    profit: number;
    shipping: number;
    supplier: number;
  };
  autoRun: boolean;
  isActive: boolean;
}

const defaultWeights = {
  demand: 25,
  competition: 20,
  profit: 30,
  shipping: 15,
  supplier: 10,
};

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<
    "shipping" | "templates" | "weights"
  >("shipping");
  const [companies, setCompanies] = useState<ShippingCompany[]>([]);
  const [templates, setTemplates] = useState<ResearchTemplate[]>([]);
  const [weights, setWeights] = useState(defaultWeights);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (activeTab === "shipping") fetchCompanies();
    if (activeTab === "templates") fetchTemplates();
  }, [activeTab]);

  async function fetchCompanies() {
    setLoading(true);
    try {
      const res = await fetch("/api/shipping");
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      setCompanies(data.companies || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  async function fetchTemplates() {
    setLoading(true);
    try {
      const res = await fetch("/api/cron/templates");
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      setTemplates(data.templates || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  const tabs = [
    { id: "shipping" as const, label: "Shipping", icon: Ship },
    { id: "templates" as const, label: "Templates", icon: Search },
    { id: "weights" as const, label: "Weights", icon: SlidersHorizontal },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-muted-foreground mt-1">
          Manage shipping companies, research templates, and scoring weights.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-border">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors",
                activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Content */}
      {activeTab === "shipping" && (
        <ShippingTab
          companies={companies}
          loading={loading}
          error={error}
          onRefresh={fetchCompanies}
        />
      )}
      {activeTab === "templates" && (
        <TemplatesTab
          templates={templates}
          loading={loading}
          error={error}
          onRefresh={fetchTemplates}
        />
      )}
      {activeTab === "weights" && (
        <WeightsTab weights={weights} onChange={setWeights} />
      )}
    </div>
  );
}

function ShippingTab({
  companies,
  loading,
  error,
  onRefresh,
}: {
  companies: ShippingCompany[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}) {
  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-48 gap-3">
        <AlertCircle className="w-10 h-10 text-danger" />
        <p className="text-muted-foreground">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {companies.length} companies configured
        </p>
        <button
          onClick={onRefresh}
          className="text-sm text-primary hover:underline"
        >
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {companies.map((company) => (
          <div
            key={company._id}
            className={cn(
              "bg-card border rounded-lg p-5",
              company.isActive ? "border-border" : "border-border opacity-60",
            )}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-foreground">
                  {company.name}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {company.slug}
                </p>
              </div>
              <span
                className={cn(
                  "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border",
                  company.isActive
                    ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                    : "bg-gray-100 text-gray-700 border-gray-200",
                )}
              >
                {company.isActive ? "Active" : "Inactive"}
              </span>
            </div>

            <div className="mt-4 space-y-2 text-sm">
              <p className="text-muted-foreground">
                <span className="font-medium text-foreground">WhatsApp:</span>{" "}
                {company.contact.whatsapp}
              </p>
              {company.rates.air?.pricePerKg && (
                <p className="text-muted-foreground">
                  <span className="font-medium text-foreground">Air:</span> $
                  {company.rates.air.pricePerKg}/kg ·{" "}
                  {company.rates.air.deliveryDays} days
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5 mt-4">
              {Object.entries(company.services).map(([service, enabled]) => (
                <span
                  key={service}
                  className={cn(
                    "px-2 py-0.5 rounded text-xs border",
                    enabled
                      ? "bg-primary/5 text-primary border-primary/20"
                      : "bg-muted text-muted-foreground border-border",
                  )}
                >
                  {service.replace(/([A-Z])/g, " $1").trim()}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TemplatesTab({
  templates,
  loading,
  error,
  onRefresh,
}: {
  templates: ResearchTemplate[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}) {
  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-48 gap-3">
        <AlertCircle className="w-10 h-10 text-danger" />
        <p className="text-muted-foreground">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {templates.length} templates saved
        </p>
        <button
          onClick={onRefresh}
          className="text-sm text-primary hover:underline"
        >
          Refresh
        </button>
      </div>

      <div className="space-y-3">
        {templates.map((template) => (
          <div
            key={template._id}
            className="bg-card border border-border rounded-lg p-5"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-foreground">
                  {template.name}
                </h3>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {template.query.keyword} ·{" "}
                  {template.query.platforms.join(", ")}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {template.autoRun && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-700 border border-blue-200">
                    Auto-run
                  </span>
                )}
                <span
                  className={cn(
                    "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border",
                    template.isActive
                      ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                      : "bg-gray-100 text-gray-700 border-gray-200",
                  )}
                >
                  {template.isActive ? "Active" : "Inactive"}
                </span>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-4 text-sm text-muted-foreground">
              <span>D: {Math.round(template.weights.demand * 100)}%</span>
              <span>C: {Math.round(template.weights.competition * 100)}%</span>
              <span>P: {Math.round(template.weights.profit * 100)}%</span>
              <span>S: {Math.round(template.weights.shipping * 100)}%</span>
              <span>Su: {Math.round(template.weights.supplier * 100)}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function WeightsTab({
  weights,
  onChange,
}: {
  weights: typeof defaultWeights;
  onChange: (w: typeof defaultWeights) => void;
}) {
  const total = Object.values(weights).reduce((a, b) => a + b, 0);

  return (
    <div className="max-w-md space-y-6">
      <div className="bg-card border border-border rounded-lg p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-foreground">
            Default Scoring Weights
          </h3>
          <span
            className={cn(
              "text-xs font-medium px-2 py-1 rounded-full",
              total === 100
                ? "bg-emerald-100 text-emerald-700"
                : "bg-amber-100 text-amber-700",
            )}
          >
            {total}%
          </span>
        </div>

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
                onChange({ ...weights, [key]: parseInt(e.target.value) })
              }
              className="w-full h-2 rounded-lg appearance-none bg-muted accent-primary cursor-pointer"
            />
          </div>
        ))}

        {total !== 100 && (
          <p className="text-sm text-amber-600">
            Total must equal 100%. Currently {total}%.
          </p>
        )}

        <button
          onClick={() => onChange(defaultWeights)}
          className="text-sm text-primary hover:underline"
        >
          Reset to defaults
        </button>
      </div>
    </div>
  );
}
