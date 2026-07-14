import Link from "next/link";
import { Metadata } from "next";
import {
  Search,
  TrendingUp,
  Shield,
  Zap,
  ArrowRight,
  CheckCircle2,
  BarChart3,
  Truck,
  Bot,
} from "lucide-react";

export const metadata: Metadata = {
  title: "ImportOS — AI-Powered Import Research for Nigeria",
  description:
    "Find profitable products to import from China. AI scoring, real-time research, and procurement tracking — built for Nigerian entrepreneurs.",
  keywords: [
    "import from china",
    "nigeria import business",
    "1688 sourcing",
    "product research",
    "ai import tool",
  ],
};

const features = [
  {
    icon: Search,
    title: "AI Product Research",
    description:
      "Search 1688 and other marketplaces. Our AI scores every product on demand, competition, profit, shipping, and supplier trust.",
  },
  {
    icon: TrendingUp,
    title: "Profit Calculator",
    description:
      "Instant landed cost estimates including shipping, customs, Paystack fees, and ad reserve. Know your margin before you buy.",
  },
  {
    icon: Shield,
    title: "Supplier Scoring",
    description:
      "Every supplier is scored on years in business, ratings, and sales history. Avoid scams. Buy with confidence.",
  },
  {
    icon: Truck,
    title: "Procurement Tracking",
    description:
      "Track every order from quote to arrival. Know exactly where your shipment is at every stage.",
  },
  {
    icon: Bot,
    title: "AI Assistant",
    description:
      "Ask questions, compare products, get recommendations. Your personal import analyst available 24/7.",
  },
  {
    icon: BarChart3,
    title: "Knowledge Base",
    description:
      "Learn from every decision. Save rejections, wins, and lessons. The system gets smarter as you use it.",
  },
];

const steps = [
  {
    number: "01",
    title: "Research",
    description:
      "Enter a keyword. Our AI scans marketplaces and scores products.",
  },
  {
    number: "02",
    title: "Decide",
    description:
      "Review scores, evidence, and AI recommendations. Buy, watch, or avoid.",
  },
  {
    number: "03",
    title: "Import",
    description:
      "Create procurement orders, track shipments, and manage your pipeline.",
  },
  {
    number: "04",
    title: "Sell",
    description: "Launch your product in Nigeria with data-backed confidence.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-sm">
                IO
              </span>
            </div>
            <span className="font-semibold text-foreground">ImportOS</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link
              href="/dashboard"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Dashboard
            </Link>
            <Link
              href="/dashboard/research/new"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 transition-colors"
            >
              Start Research
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
            <Zap className="w-4 h-4" />
            Now supporting 1688.com sourcing
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground tracking-tight">
            Find Profitable Products{" "}
            <span className="text-primary">to Import</span>
          </h1>
          <p className="mt-6 text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            AI-powered research engine for entrepreneurs. Score products,
            calculate landed costs, and track procurement all in one place.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/dashboard/research/new"
              className="inline-flex items-center gap-2 px-6 py-3.5 bg-primary text-primary-foreground rounded-lg text-base font-medium hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20"
            >
              <Search className="w-5 h-5" />
              Start Free Research
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 px-6 py-3.5 bg-card text-foreground border border-border rounded-lg text-base font-medium hover:bg-muted transition-colors"
            >
              View Dashboard
            </Link>
          </div>
          <div className="mt-8 flex items-center justify-center gap-6 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              No credit card
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              1688 connector included
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              GPT-4o scoring
            </span>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-4 sm:px-6 bg-muted/30">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-foreground">How It Works</h2>
            <p className="mt-3 text-muted-foreground">
              From idea to import in four simple steps.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step) => (
              <div key={step.number} className="relative">
                <span className="text-5xl font-bold text-primary/10">
                  {step.number}
                </span>
                <h3 className="text-lg font-semibold text-foreground mt-2">
                  {step.title}
                </h3>
                <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-foreground">
              Everything You Need to Import Smart
            </h2>
            <p className="mt-3 text-muted-foreground">
              Built by importers, for importers. Every feature solves a real
              problem.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="p-6 rounded-xl border border-border bg-card hover:border-primary/20 hover:shadow-md transition-all"
                >
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5 text-primary" />
                  </div>
                  <h3 className="font-semibold text-foreground">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 sm:px-6 bg-primary text-primary-foreground">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl font-bold">
            Ready to Find Your Next Product?
          </h2>
          <p className="mt-4 text-primary-foreground/80 text-lg">
            Join entrepreneurs using data, not guesswork, to build profitable
            import businesses.
          </p>
          <div className="mt-8">
            <Link
              href="/dashboard/research/new"
              className="inline-flex items-center gap-2 px-8 py-4 bg-background text-foreground rounded-lg text-base font-medium hover:bg-background/90 transition-colors shadow-xl"
            >
              <Search className="w-5 h-5" />
              Start Researching Now
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 sm:px-6 border-t border-border">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-xs">
                IO
              </span>
            </div>
            <span className="text-sm font-medium text-foreground">
              ImportAI
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            Built for importers. No fluff. Just data.
          </p>
        </div>
      </footer>
    </div>
  );
}
