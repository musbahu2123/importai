import { chromium, Browser, Page } from "playwright";

export interface DownloadResult {
  html: string;
  url: string;
  statusCode: number;
  headers: Record<string, string>;
}

let browserInstance: Browser | null = null;

async function getBrowser(): Promise<Browser> {
  if (!browserInstance) {
    browserInstance = await chromium.launch({
      headless: true,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-accelerated-2d-canvas",
        "--disable-gpu",
      ],
    });
  }
  return browserInstance;
}

export async function download1688(url: string): Promise<DownloadResult> {
  const browser = await getBrowser();
  const context = await browser.newContext({
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.0",
    viewport: { width: 1920, height: 1080 },
    locale: "zh-CN",
    extraHTTPHeaders: {
      "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
      Accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
    },
  });

  const page = await context.newPage();

  try {
    // Set timeout for navigation
    const response = await page.goto(url, {
      waitUntil: "networkidle",
      timeout: 30000,
    });

    if (!response) {
      throw new Error("No response received from 1688");
    }

    // Wait for key elements to load
    await page.waitForLoadState("domcontentloaded", { timeout: 15000 });

    // Additional wait for dynamic content
    try {
      await page.waitForSelector(".offer-title, .title-text, h1", {
        timeout: 10000,
      });
    } catch {
      console.log(
        "[1688 Downloader] Title selector not found, continuing with available content",
      );
    }

    // Scroll to trigger lazy loading
    await page.evaluate(() =>
      window.scrollTo(0, document.body.scrollHeight / 2),
    );
    await page.waitForTimeout(2000);

    const html = await page.content();
    const headers: Record<string, string> = {};
    response.headers().forEach((value, key) => {
      headers[key] = value;
    });

    return {
      html,
      url: page.url(),
      statusCode: response.status(),
      headers,
    };
  } catch (error) {
    console.error("[1688 Downloader] Error:", error);
    throw error;
  } finally {
    await context.close();
  }
}

export async function search1688(
  keyword: string,
  pageNum: number = 1,
): Promise<DownloadResult> {
  // 1688 search URL format
  const encodedKeyword = encodeURIComponent(keyword);
  const searchUrl = `https://s.1688.com/selloffer/offer_search.htm?keywords=${encodedKeyword}&beginPage=${pageNum}`;

  return download1688(searchUrl);
}

export async function closeBrowser(): Promise<void> {
  if (browserInstance) {
    await browserInstance.close();
    browserInstance = null;
  }
}
