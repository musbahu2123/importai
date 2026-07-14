import * as cheerio from "cheerio";
import { RawListing, ConfidenceField } from "@/types";
import { Marketplace } from "@/types/marketplace";

function createConfidenceField<T>(
  value: T,
  confidence: number,
  source: string,
): ConfidenceField<T> {
  return {
    value,
    confidence,
    source,
    extractedAt: new Date(),
  };
}

function extractPrice(
  priceText: string | undefined,
): { value: number; currency: string } | null {
  if (!priceText) return null;

  const clean = priceText
    .replace(/\s+/g, "")
    .replace(/[¥￥]/g, "")
    .replace(/,/g, "")
    .replace(/元/g, "");

  const match = clean.match(/(\d+\.?\d*)/);
  if (!match) return null;

  const value = parseFloat(match[1]);
  let currency = "CNY";
  if (priceText.includes("$") || priceText.includes("USD")) {
    currency = "USD";
  }

  return { value, currency };
}

function extractWeight(title: string): number | null {
  const patterns = [
    /(\d+\.?\d*)\s*g/i,
    /(\d+\.?\d*)\s*克/,
    /(\d+\.?\d*)\s*kg/i,
    /(\d+\.?\d*)\s*千克/,
  ];

  for (const pattern of patterns) {
    const match = title.match(pattern);
    if (match) {
      let weight = parseFloat(match[1]);
      if (pattern.source.includes("kg") || pattern.source.includes("千克")) {
        weight *= 1000;
      }
      return Math.round(weight);
    }
  }
  return null;
}

function extractDimensions(
  title: string,
): { l: number; w: number; h: number } | null {
  const pattern =
    /(\d+\.?\d*)\s*[xX×*]\s*(\d+\.?\d*)\s*[xX×*]\s*(\d+\.?\d*)\s*(cm|厘米|mm|毫米)?/i;
  const match = title.match(pattern);

  if (match) {
    let l = parseFloat(match[1]);
    let w = parseFloat(match[2]);
    let h = parseFloat(match[3]);
    const unit = match[4];
    if (unit === "mm" || unit === "毫米") {
      l /= 10;
      w /= 10;
      h /= 10;
    }
    return { l: Math.round(l), w: Math.round(w), h: Math.round(h) };
  }
  return null;
}

function extractMOQ(title: string, moqText: string | undefined): number | null {
  if (moqText) {
    const match = moqText.match(/(\d+)/);
    if (match) return parseInt(match[1]);
  }
  const patterns = [
    /MOQ[:\s]*(\d+)/i,
    /(\d+)\s*(pcs|pieces|件|个)/i,
    /起订量[:\s]*(\d+)/,
    /最小起订量[:\s]*(\d+)/,
  ];
  for (const pattern of patterns) {
    const match = title.match(pattern);
    if (match) return parseInt(match[1]);
  }
  return null;
}

function extractListingId(url: string): string {
  const match = url.match(/goods_id=(\d+)/);
  if (match) return match[1];
  return `pdd-${Buffer.from(url).toString("base64").substring(0, 12)}`;
}

export function extractPinduoduoProduct(html: string, url: string): RawListing {
  const $ = cheerio.load(html);

  // Title extraction
  let title = "";
  const titleSelectors = [
    ".goods-name",
    "h1",
    ".title",
    "[data-testid='goods-name']",
    ".product-name",
  ];
  for (const selector of titleSelectors) {
    title = $(selector).first().text().trim();
    if (title) break;
  }

  // Price extraction
  let price = 0;
  let currency = "CNY";
  const priceSelectors = [
    ".price",
    ".goods-price",
    ".after-price",
    ".sku-price",
    ".current-price",
    '[class*="price"]',
  ];
  for (const selector of priceSelectors) {
    const priceText = $(selector).first().text().trim();
    const extracted = extractPrice(priceText);
    if (extracted) {
      price = extracted.value;
      currency = extracted.currency;
      break;
    }
  }

  // Images
  const images: string[] = [];
  const imageSelectors = [
    ".gallery img",
    ".swipe-item img",
    ".product-images img",
    "img[data-src]",
    "img[src]",
  ];
  for (const selector of imageSelectors) {
    $(selector).each((_, el) => {
      const src = $(el).attr("data-src") || $(el).attr("src");
      if (src && !images.includes(src)) {
        const fullUrl = src.startsWith("http")
          ? src
          : src.startsWith("//")
            ? `https:${src}`
            : `https:${src}`;
        images.push(fullUrl);
      }
    });
    if (images.length > 0) break;
  }

  // Seller info
  let sellerName = "";
  const sellerSelectors = [
    ".store-name",
    ".shop-name",
    ".merchant-name",
    '[class*="store"]',
    '[class*="shop"]',
  ];
  for (const selector of sellerSelectors) {
    sellerName = $(selector).first().text().trim();
    if (sellerName) break;
  }

  let sellerId = "";
  const sellerLink = $('a[href*="mall_id"]').first().attr("href");
  if (sellerLink) {
    const match = sellerLink.match(/mall_id=(\d+)/);
    if (match) sellerId = match[1];
  }
  if (!sellerId) {
    sellerId = `pdd-${sellerName.replace(/\s+/g, "-").toLowerCase().substring(0, 30)}`;
  }

  // Sales count
  let sales: number | undefined;
  const salesSelectors = [
    ".sales-count",
    ".sold-count",
    '[class*="sales"]',
    '[class*="sold"]',
  ];
  for (const selector of salesSelectors) {
    const salesText = $(selector).first().text();
    const match = salesText.match(/(\d+)/);
    if (match) {
      sales = parseInt(match[1]);
      break;
    }
  }

  // Reviews
  let reviews: number | undefined;
  const reviewSelectors = [
    ".review-count",
    ".comment-count",
    '[class*="review"]',
    '[class*="comment"]',
  ];
  for (const selector of reviewSelectors) {
    const reviewText = $(selector).first().text();
    const match = reviewText.match(/(\d+)/);
    if (match) {
      reviews = parseInt(match[1]);
      break;
    }
  }

  // Weight and dimensions from title
  const weightGrams = extractWeight(title);
  const dimensions = extractDimensions(title);

  // MOQ
  const moqText = $('[class*="moq"], [class*="min-order"]').first().text();
  const moq = extractMOQ(title, moqText);

  // In stock
  const inStock = !$('[class*="out-of-stock"], [class*="sold-out"]').length;

  // Seller years
  let sellerYears: number | undefined;
  const yearsText = $('[class*="years"], [class*="established"]')
    .first()
    .text();
  const yearsMatch = yearsText.match(/(\d+)/);
  if (yearsMatch) sellerYears = parseInt(yearsMatch[1]);

  // Seller rating
  let sellerRating: number | undefined;
  const ratingText = $('[class*="rating"], [class*="score"]').first().text();
  const ratingMatch = ratingText.match(/(\d+\.?\d*)/);
  if (ratingMatch) sellerRating = parseFloat(ratingMatch[1]);

  return {
    platform: Marketplace.PINDUODUO,
    platformListingId: extractListingId(url),
    url,

    title: createConfidenceField(title, title ? 0.85 : 0.3, "pinduoduo_html"),
    price: createConfidenceField(
      price,
      price > 0 ? 0.9 : 0.2,
      "pinduoduo_html",
    ),
    currency: createConfidenceField(currency, 0.9, "pinduoduo_html"),
    images: createConfidenceField(
      images,
      images.length > 0 ? 0.85 : 0.3,
      "pinduoduo_html",
    ),
    weightGrams: weightGrams
      ? createConfidenceField(weightGrams, 0.6, "pinduoduo_title_inferred")
      : undefined,
    dimensions: dimensions
      ? createConfidenceField(dimensions, 0.5, "pinduoduo_title_inferred")
      : undefined,
    moq: moq ? createConfidenceField(moq, 0.6, "pinduoduo_html") : undefined,
    sales: sales
      ? createConfidenceField(sales, 0.7, "pinduoduo_html")
      : undefined,
    reviews: reviews
      ? createConfidenceField(reviews, 0.7, "pinduoduo_html")
      : undefined,
    reviewScore: undefined,
    inStock: createConfidenceField(inStock, 0.8, "pinduoduo_html"),

    sellerName: createConfidenceField(
      sellerName,
      sellerName ? 0.8 : 0.3,
      "pinduoduo_html",
    ),
    sellerId,
    sellerRating: sellerRating
      ? createConfidenceField(sellerRating, 0.7, "pinduoduo_html")
      : undefined,
    sellerYears: sellerYears
      ? createConfidenceField(sellerYears, 0.6, "pinduoduo_html")
      : undefined,

    platformData: {
      htmlLength: html.length,
      titleSelectorsTried: titleSelectors.length,
      priceSelectorsTried: priceSelectors.length,
    },

    scrapedAt: new Date(),
  };
}

export function extractPinduoduoSearchResults(
  html: string,
  baseUrl: string,
): RawListing[] {
  const $ = cheerio.load(html);
  const listings: RawListing[] = [];

  const itemSelectors = [
    ".goods-item",
    ".search-goods-item",
    "[data-testid='goods-item']",
    ".product-item",
    '[class*="goods-item"]',
  ];

  for (const selector of itemSelectors) {
    $(selector).each((_, el) => {
      try {
        const $el = $(el);

        const title =
          $el.find(".goods-name, .title, h3").first().text().trim() ||
          $el.find(".goods-name, .title").first().attr("title")?.trim();

        const priceText = $el
          .find(".price, .goods-price")
          .first()
          .text()
          .trim();
        const priceExtracted = extractPrice(priceText);

        const link = $el.find("a").first().attr("href") || "";
        let fullUrl = link;
        if (link && !link.startsWith("http")) {
          fullUrl = link.startsWith("//")
            ? `https:${link}`
            : `https://mobile.yangkeduo.com${link}`;
        }

        const img =
          $el.find("img").first().attr("data-src") ||
          $el.find("img").first().attr("src") ||
          "";
        const fullImg = img.startsWith("http")
          ? img
          : img.startsWith("//")
            ? `https:${img}`
            : `https:${img}`;

        if (title && priceExtracted) {
          listings.push({
            platform: Marketplace.PINDUODUO,
            platformListingId:
              extractListingId(fullUrl) || `pdd-search-${listings.length}`,
            url: fullUrl || baseUrl,

            title: createConfidenceField(title, 0.8, "pinduoduo_search_html"),
            price: createConfidenceField(
              priceExtracted.value,
              0.85,
              "pinduoduo_search_html",
            ),
            currency: createConfidenceField(
              priceExtracted.currency,
              0.9,
              "pinduoduo_search_html",
            ),
            images: createConfidenceField(
              fullImg ? [fullImg] : [],
              fullImg ? 0.8 : 0.3,
              "pinduoduo_search_html",
            ),

            sellerName: createConfidenceField(
              "Unknown",
              0.3,
              "pinduoduo_search_html",
            ),
            sellerId: `pdd-search-${listings.length}`,

            platformData: {
              searchResult: true,
            },

            scrapedAt: new Date(),
          });
        }
      } catch (err) {
        console.error("[Pinduoduo Extractor] Error parsing search item:", err);
      }
    });

    if (listings.length > 0) break;
  }

  return listings;
}
