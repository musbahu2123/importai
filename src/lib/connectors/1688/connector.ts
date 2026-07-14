import { Connector, SearchOptions } from "../types";
import { RawListing } from "@/types";
import { Marketplace } from "@/types/marketplace";
import { download1688, search1688 } from "./downloader";
import { extract1688Product, extract1688SearchResults } from "./extractor";

export const connector1688: Connector = {
  name: "1688.com",
  slug: "1688",
  marketplace: Marketplace.ONE_SIX_EIGHT_EIGHT,

  async search(options: SearchOptions): Promise<RawListing[]> {
    const { keyword, limit = 10 } = options;

    const results: RawListing[] = [];
    let page = 1;

    while (results.length < limit && page <= 3) {
      const download = await search1688(keyword, page);
      const listings = extract1688SearchResults(download.html, download.url);

      results.push(...listings);
      page++;

      if (results.length < limit) {
        await new Promise((r) => setTimeout(r, 1500));
      }
    }

    return results.slice(0, limit);
  },

  async download(url: string): Promise<string> {
    const result = await download1688(url);
    return result.html;
  },

  async extract(html: string, url: string): Promise<RawListing> {
    return extract1688Product(html, url);
  },
};

export default connector1688;
