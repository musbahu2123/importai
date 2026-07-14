import { Connector, SearchOptions } from "../types";
import { RawListing } from "@/types";
import { Marketplace } from "@/types/marketplace";
import { downloadPinduoduo, searchPinduoduo } from "./downloader";
import {
  extractPinduoduoProduct,
  extractPinduoduoSearchResults,
} from "./extractor";

export const connectorPinduoduo: Connector = {
  name: "Pinduoduo",
  slug: "pinduoduo",
  marketplace: Marketplace.PINDUODUO,

  async search(options: SearchOptions): Promise<RawListing[]> {
    const { keyword, limit = 10 } = options;

    const results: RawListing[] = [];
    let page = 1;

    while (results.length < limit && page <= 3) {
      try {
        const download = await searchPinduoduo(keyword, page);
        const listings = extractPinduoduoSearchResults(
          download.html,
          download.url,
        );

        results.push(...listings);
        page++;

        if (results.length < limit) {
          await new Promise((r) => setTimeout(r, 2000));
        }
      } catch (error) {
        console.error(
          `[Pinduoduo Connector] Search page ${page} failed:`,
          error,
        );
        break;
      }
    }

    return results.slice(0, limit);
  },

  async download(url: string): Promise<string> {
    const result = await downloadPinduoduo(url);
    return result.html;
  },

  async extract(html: string, url: string): Promise<RawListing> {
    return extractPinduoduoProduct(html, url);
  },
};

export default connectorPinduoduo;
