import { Marketplace } from "./marketplace";

export interface IProduct {
  _id: string;
  title: string;
  slug: string;
  category: string;

  fingerprint: {
    normalizedTitle: string;
    titleWords: string[];
    category: string;
    weightGrams?: number;
    priceRange: "under-10" | "10-50" | "50-100" | "100-500" | "500-plus";
  };

  listings: {
    listingId: string;
    platform: Marketplace;
    isPrimary: boolean;
  }[];

  currentFacts: {
    bestPrice: number;
    bestPriceCurrency: string;
    bestPriceSource: Marketplace;
    weightGrams?: number;
    topSupplier: string;
    totalSales?: number;
  };

  status:
    | "discovered"
    | "researched"
    | "saved"
    | "ordered"
    | "in_transit"
    | "listed"
    | "selling"
    | "discontinued";

  createdAt: Date;
  updatedAt: Date;
}
