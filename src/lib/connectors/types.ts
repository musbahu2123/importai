import { RawListing } from "@/types";
import { Marketplace } from "@/types/marketplace";

export interface SearchOptions {
  keyword: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: "price" | "sales" | "rating";
  limit?: number;
}

export interface Connector {
  name: string;
  slug: string;
  marketplace: Marketplace;

  search(options: SearchOptions): Promise<RawListing[]>;
  download(url: string): Promise<string>;
  extract(html: string, url: string): Promise<RawListing>;
}
