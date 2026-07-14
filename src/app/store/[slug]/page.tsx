import { notFound } from "next/navigation";
import { Metadata } from "next";
import Link from "next/link";
import { formatNgn } from "@/lib/utils";
import {
  ShoppingCart,
  Truck,
  Shield,
  Clock,
  CheckCircle2,
  Star,
  ArrowLeft,
  MessageCircle,
} from "lucide-react";

// This would fetch from your API in production
async function getProduct(slug: string) {
  // Placeholder — replace with real API call
  // const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/store/products/${slug}`);
  // if (!res.ok) return null;
  // return res.json();

  // For now, return null to trigger notFound
  return null;
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  return {
    title: `Buy ${params.slug.replace(/-/g, " ")} — ImportOS Store`,
    description: "Direct from China to Nigeria. Cash on delivery available.",
  };
}

export default async function StoreProductPage({
  params,
}: {
  params: { slug: string };
}) {
  const product = await getProduct(params.slug);

  // Since we don't have the store API yet, show a coming soon page
  // In production, this would be: if (!product) notFound();

  return (
    <div className="min-h-screen bg-background">
      {/* Simple Header */}
      <header className="h-14 border-b border-border bg-card flex items-center px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to ImportAI
        </Link>
      </header>

      {/* Coming Soon */}
      <div className="flex flex-col items-center justify-center min-h-[80vh] px-4 text-center">
        <ShoppingCart className="w-16 h-16 text-muted-foreground/30 mb-6" />
        <h1 className="text-2xl font-bold text-foreground">
          Store Coming Soon
        </h1>
        <p className="text-muted-foreground mt-2 max-w-md">
          The public store is under construction. For now, use the dashboard to
          research and manage your imports.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
}
