import { chromium, Browser, BrowserContext, Page } from "playwright";

export interface DownloadResult {
  html: string;
  url: string;
  statusCode: number;
  headers: Record<string, string>;
}

const USER_AGENTS = [
  "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1",
  "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.0",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0.0.0 Mobile/15E148 Safari/604.1",
  "Mozilla/5.0 (Linux; Android 13; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.0",
];

function getRandomUserAgent(): string {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
}

function getRandomDelay(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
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
        "--disable-blink-features=AutomationControlled",
        "--disable-web-security",
        "--disable-features=IsolateOrigins,site-per-process",
      ],
    });
  }
  return browserInstance;
}

async function applyStealthPatches(context: BrowserContext): Promise<void> {
  await context.addInitScript(() => {
    // Remove webdriver property
    Object.defineProperty(navigator, "webdriver", {
      get: () => undefined,
    });

    // Mock plugins
    Object.defineProperty(navigator, "plugins", {
      get: () => [
        {
          name: "Chrome PDF Plugin",
          filename: "internal-pdf-viewer",
          description: "Portable Document Format",
          version: "undefined",
          length: 1,
        },
        {
          name: "Chrome PDF Viewer",
          filename: "mhjfbmdgcfjbbpaeojofohoefgiehjai",
          description: "Portable Document Format",
          version: "undefined",
          length: 1,
        },
        {
          name: "Native Client",
          filename: "internal-nacl-plugin",
          description: "",
          version: "undefined",
          length: 2,
        },
      ],
    });

    // Mock languages
    Object.defineProperty(navigator, "languages", {
      get: () => ["zh-CN", "zh", "en-US", "en"],
    });

    // Override permissions
    const originalQuery = window.navigator.permissions.query;
    window.navigator.permissions.query = (parameters: any) =>
      parameters.name === "notifications"
        ? Promise.resolve({ state: Notification.permission } as any)
        : originalQuery(parameters);

    // Hide automation
    (window as any).chrome = { runtime: {} };

    // Patch WebGL
    const getParameter = WebGLRenderingContext.prototype.getParameter;
    WebGLRenderingContext.prototype.getParameter = function (
      parameter: number,
    ) {
      if (parameter === 37445) return "Intel Inc.";
      if (parameter === 37446) return "Intel Iris OpenGL Engine";
      return getParameter(parameter);
    };
  });
}

function getProxyServer(): string | undefined {
  return process.env.PDD_PROXY_URL || process.env.SCRAPER_PROXY_URL;
}

async function createContext(): Promise<BrowserContext> {
  const browser = await getBrowser();
  const proxy = getProxyServer();

  const contextOptions: any = {
    userAgent: getRandomUserAgent(),
    viewport: { width: 414, height: 896 }, // Mobile viewport
    locale: "zh-CN",
    timezoneId: "Asia/Shanghai",
    extraHTTPHeaders: {
      "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
      Accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
      "Sec-Fetch-Dest": "document",
      "Sec-Fetch-Mode": "navigate",
      "Sec-Fetch-Site": "none",
      "Sec-Fetch-User": "?1",
      "Upgrade-Insecure-Requests": "1",
    },
  };

  if (proxy) {
    contextOptions.proxy = { server: proxy };
  }

  const context = await browser.newContext(contextOptions);
  await applyStealthPatches(context);
  return context;
}

export async function downloadPinduoduo(url: string): Promise<DownloadResult> {
  const context = await createContext();
  const page = await context.newPage();

  try {
    // Random delay before navigation
    await page.waitForTimeout(getRandomDelay(1000, 3000));

    const response = await page.goto(url, {
      waitUntil: "networkidle",
      timeout: 45000,
    });

    if (!response) {
      throw new Error("No response received from Pinduoduo");
    }

    // Check for CAPTCHA or block page
    const pageTitle = await page.title();
    if (
      pageTitle.includes("验证") ||
      pageTitle.includes("Captcha") ||
      pageTitle.includes("Security") ||
      pageTitle.includes("访问受限")
    ) {
      throw new Error("Pinduoduo blocked: CAPTCHA or security check detected");
    }

    // Wait for content to load
    await page.waitForLoadState("domcontentloaded", { timeout: 20000 });

    // Try to wait for key elements
    try {
      await page.waitForSelector(".goods-name, .title, h1, .price", {
        timeout: 15000,
        state: "attached",
      });
    } catch {
      console.log(
        "[Pinduoduo Downloader] Content selectors not found, continuing with available content",
      );
    }

    // Scroll to trigger lazy loading
    await page.evaluate(() =>
      window.scrollTo(0, document.body.scrollHeight / 3),
    );
    await page.waitForTimeout(getRandomDelay(800, 1500));
    await page.evaluate(() =>
      window.scrollTo(0, (document.body.scrollHeight * 2) / 3),
    );
    await page.waitForTimeout(getRandomDelay(800, 1500));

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
    console.error("[Pinduoduo Downloader] Error:", error);
    throw error;
  } finally {
    await context.close();
  }
}

export async function searchPinduoduo(
  keyword: string,
  pageNum: number = 1,
): Promise<DownloadResult> {
  const encodedKeyword = encodeURIComponent(keyword);
  const searchUrl = `https://mobile.yangkeduo.com/search_result.html?search_key=${encodedKeyword}&page=${pageNum}`;

  return downloadPinduoduo(searchUrl);
}

export async function closeBrowser(): Promise<void> {
  if (browserInstance) {
    await browserInstance.close();
    browserInstance = null;
  }
}
