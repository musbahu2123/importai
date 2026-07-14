import { ConfidenceField } from "./confidence";
import { Marketplace } from "./marketplace";

export interface RawListing {
  platform: Marketplace;
  platformListingId: string;
  url: string;

  title: ConfidenceField<string>;
  price: ConfidenceField<number>;
  currency: ConfidenceField<string>;
  images: ConfidenceField<string[]>;
  weightGrams?: ConfidenceField<number>;
  dimensions?: ConfidenceField<{ l: number; w: number; h: number }>;
  moq?: ConfidenceField<number>;
  sales?: ConfidenceField<number>;
  reviews?: ConfidenceField<number>;
  reviewScore?: ConfidenceField<number>;
  inStock?: ConfidenceField<boolean>;

  sellerName: ConfidenceField<string>;
  sellerId: string;
  sellerRating?: ConfidenceField<number>;
  sellerYears?: ConfidenceField<number>;
  sellerOrders?: ConfidenceField<number>;

  platformData?: Record<string, any>;

  scrapedAt: Date;
}

export interface NormalizedListing {
  platform: Marketplace;
  platformListingId: string;
  url: string;
  title: string;
  priceNgn: number;
  originalPrice: number;
  originalCurrency: string;
  images: string[];
  weightGrams?: number;
  dimensions?: { l: number; w: number; h: number };
  moq?: number;
  sales?: number;
  reviews?: number;
  reviewScore?: number;
  inStock: boolean;
  sellerName: string;
  sellerId: string;
  sellerRating?: number;
  sellerYears?: number;
  sellerOrders?: number;
  scrapedAt: Date;
}
