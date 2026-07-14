import * as cheerio from "cheerio";
import { RawListing, ConfidenceField } from "@/types";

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

  // Remove whitespace and common Chinese characters
  const clean = priceText
    .replace(/\s+/g, "")
    .replace(/[¥￥]/g, "")
    .replace(/,/g, "");

  // Match number patterns
  const match = clean.match(/(\d+\.?\d*)/);
  if (!match) return null;

  const value = parseFloat(match[1]);

  // Determine currency
  let currency = "CNY";
  if (priceText.includes("$") || priceText.includes("USD")) {
    currency = "USD";
  }

  return { value, currency };
}

function extractWeight(title: string): number | null {
  // Common weight patterns in Chinese product titles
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
      // Convert kg to grams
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
  // Common dimension patterns: 10x5x3cm, 10*5*3 cm, 10×5×3厘米
  const pattern =
    /(\d+\.?\d*)\s*[xX×*]\s*(\d+\.?\d*)\s*[xX×*]\s*(\d+\.?\d*)\s*(cm|厘米|mm|毫米)?/i;
  const match = title.match(pattern);

  if (match) {
    let l = parseFloat(match[1]);
    let w = parseFloat(match[2]);
    let h = parseFloat(match[3]);

    // Convert mm to cm if needed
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
  // Try explicit MOQ text first
  if (moqText) {
    const match = moqText.match(/(\d+)/);
    if (match) return parseInt(match[1]);
  }

  // Try title patterns: "MOQ 100", "100pcs", "100 pieces", "起订量100"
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

export function extract1688Product(html: string, url: string): RawListing {
  const $ = cheerio.load(html);

  // Title extraction - multiple selectors for resilience
  let title = "";
  const titleSelectors = [
    ".offer-title h1",
    ".title-text",
    "h1.title",
    ".d-title",
    "h1",
  ];

  for (const selector of titleSelectors) {
    title = $(selector).first().text().trim();
    if (title) break;
  }

  // Price extraction
  let price = 0;
  let currency = "CNY";
  const priceSelectors = [
    ".price-now .price",
    ".price-original",
    ".offer-price",
    ".price",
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
    ".detail-gallery-img img",
    ".offer-img img",
    ".image-list img",
    "img[data-src]",
    'img[src*="alicdn"]',
  ];

  for (const selector of imageSelectors) {
    $(selector).each((_, el) => {
      const src = $(el).attr("data-src") || $(el).attr("src");
      if (src && !images.includes(src)) {
        // Ensure full URL
        const fullUrl = src.startsWith("http") ? src : `https:${src}`;
        images.push(fullUrl);
      }
    });
    if (images.length > 0) break;
  }

  // Seller info
  let sellerName = "";
  let sellerId = "";
  const sellerSelectors = [
    ".company-name",
    ".supplier-name",
    '[class*="company"]',
    '[class*="seller"]',
  ];

  for (const selector of sellerSelectors) {
    sellerName = $(selector).first().text().trim();
    if (sellerName) break;
  }

  // Try to extract seller ID from URL or data attributes
  const sellerLink = $('a[href*="winport"]').first().attr("href");
  if (sellerLink) {
    const match = sellerLink.match(/winport\/(\d+)/);
    if (match) sellerId = match[1];
  }

  // Fallback: generate from name
  if (!sellerId) {
    sellerId = `1688-${sellerName.replace(/\s+/g, "-").toLowerCase().substring(0, 30)}`;
  }

  // Sales count
  let sales: number | undefined;
  const salesSelectors = [".sold-count", '[class*="sold"]', '[class*="sales"]'];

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
  let reviewScore: number | undefined;
  const reviewSelectors = [".review-count", '[class*="review"]'];

  for (const selector of reviewSelectors) {
    const reviewText = $(selector).first().text();
    const match = reviewText.match(/(\d+)/);
    if (match) {
      reviews = parseInt(match[1]);
      break;
    }
  }

  // Extract weight from title
  const weightGrams = extractWeight(title);

  // Extract dimensions from title
  const dimensions = extractDimensions(title);

  // Extract MOQ
  const moqText = $('[class*="moq"], [class*="min-order"]').first().text();
  const moq = extractMOQ(title, moqText);

  // In stock detection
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
    platform: "1688",
    platformListingId: extractListingId(url),
    url,

    title: createConfidenceField(title, title ? 0.9 : 0.3, "1688_html"),
    price: createConfidenceField(price, price > 0 ? 0.95 : 0.2, "1688_html"),
    currency: createConfidenceField(currency, 0.95, "1688_html"),
    images: createConfidenceField(
      images,
      images.length > 0 ? 0.9 : 0.3,
      "1688_html",
    ),
    weightGrams: weightGrams
      ? createConfidenceField(weightGrams, 0.6, "1688_title_inferred")
      : undefined,
    dimensions: dimensions
      ? createConfidenceField(dimensions, 0.5, "1688_title_inferred")
      : undefined,
    moq: moq ? createConfidenceField(moq, 0.6, "1688_html") : undefined,
    sales: sales ? createConfidenceField(sales, 0.7, "1688_html") : undefined,
    reviews: reviews
      ? createConfidenceField(reviews, 0.7, "1688_html")
      : undefined,
    reviewScore: reviewScore
      ? createConfidenceField(reviewScore, 0.6, "1688_html")
      : undefined,
    inStock: createConfidenceField(inStock, 0.8, "1688_html"),

    sellerName: createConfidenceField(
      sellerName,
      sellerName ? 0.85 : 0.3,
      "1688_html",
    ),
    sellerId,
    sellerRating: sellerRating
      ? createConfidenceField(sellerRating, 0.7, "1688_html")
      : undefined,
    sellerYears: sellerYears
      ? createConfidenceField(sellerYears, 0.6, "1688_html")
      : undefined,

    platformData: {
      htmlLength: html.length,
      titleSelectorsTried: titleSelectors.length,
      priceSelectorsTried: priceSelectors.length,
    },

    scrapedAt: new Date(),
  };
}

function extractListingId(url: string): string {
  // Extract ID from 1688 URLs
  // Patterns: offer/123456.html, detail/123456.html, etc.
  const patterns = [/offer\/(\d+)\.html/, /detail\/(\d+)\.html/, /id=(\d+)/];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }

  // Fallback: hash the URL
  return `1688-${Buffer.from(url).toString("base64").substring(0, 12)}`;
}

export function extract1688SearchResults(
  html: string,
  baseUrl: string,
): RawListing[] {
  const $ = cheerio.load(html);
  const listings: RawListing[] = [];

  // 1688 search result selectors
  const itemSelectors = [
    ".offer-item",
    "[data-offer]",
    ".sm-offer-item",
    ".common-offer",
    ".offer-list .offer-item",
  ];

  for (const selector of itemSelectors) {
    $(selector).each((_, el) => {
      try {
        const $el = $(el);

        const title =
          $el.find(".title, .offer-title, a[title]").first().attr("title") ||
          $el.find(".title, .offer-title").first().text().trim();

        const priceText = $el
          .find(".price, .offer-price")
          .first()
          .text()
          .trim();
        const priceExtracted = extractPrice(priceText);

        const link = $el.find("a").first().attr("href") || "";
        const fullUrl = link.startsWith("http") ? link : `https:${link}`;

        const img = $el.find("img").first().attr("src") || "";
        const fullImg = img.startsWith("http") ? img : `https:${img}`;

        if (title && priceExtracted) {
          listings.push({
            platform: "1688",
            platformListingId:
              extractListingId(fullUrl) || `1688-search-${listings.length}`,
            url: fullUrl || baseUrl,

            title: createConfidenceField(title, 0.8, "1688_search_html"),
            price: createConfidenceField(
              priceExtracted.value,
              0.85,
              "1688_search_html",
            ),
            currency: createConfidenceField(
              priceExtracted.currency,
              0.9,
              "1688_search_html",
            ),
            images: createConfidenceField(
              fullImg ? [fullImg] : [],
              fullImg ? 0.8 : 0.3,
              "1688_search_html",
            ),

            sellerName: createConfidenceField(
              "Unknown",
              0.3,
              "1688_search_html",
            ),
            sellerId: `1688-search-${listings.length}`,

            platformData: {
              searchResult: true,
            },

            scrapedAt: new Date(),
          });
        }
      } catch (err) {
        console.error("[1688 Extractor] Error parsing search item:", err);
      }
    });

    if (listings.length > 0) break; // Stop if we found items with this selector
  }

  return listings;
}
