import axios from "axios";

// Cache structure
interface RateCache {
  rate: number;
  from: string;
  to: string;
  cachedAt: Date;
  expiresAt: Date;
}

const cache: Map<string, RateCache> = new Map();
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

function getCacheKey(from: string, to: string): string {
  return `${from.toUpperCase()}-${to.toUpperCase()}`;
}

function isExpired(entry: RateCache): boolean {
  return new Date() > entry.expiresAt;
}

// Free API: exchangerate-api.com (no key needed for basic tier)

export async function getExchangeRate(
  from: string,
  to: string,
  forceRefresh: boolean = false,
): Promise<number> {
  const key = getCacheKey(from, to);

  // Check cache
  if (!forceRefresh) {
    const cached = cache.get(key);
    if (cached && !isExpired(cached)) {
      console.log(`[Exchange] Cache hit: ${key} = ${cached.rate}`);
      return cached.rate;
    }
  }

  // Try API
  try {
    const response = await axios.get(
      `https://api.exchangerate-api.com/v4/latest/${from.toUpperCase()}`,
      { timeout: 10000 },
    );

    const rate = response.data.rates[to.toUpperCase()];

    if (!rate) {
      throw new Error(`Rate not found for ${from} to ${to}`);
    }

    // Cache the result
    const now = new Date();
    cache.set(key, {
      rate,
      from: from.toUpperCase(),
      to: to.toUpperCase(),
      cachedAt: now,
      expiresAt: new Date(now.getTime() + CACHE_TTL_MS),
    });

    console.log(`[Exchange] API fetch: ${key} = ${rate}`);
    return rate;
  } catch (error) {
    console.error(`[Exchange] API failed for ${key}:`, error);

    // Try fallback
    const fallbackKey = `${from.toUpperCase()}-${to.toUpperCase()}`;
    const fallback = FALLBACK_RATES[fallbackKey];

    if (fallback) {
      console.log(`[Exchange] Using fallback: ${key} = ${fallback}`);
      return fallback;
    }

    // Try inverse
    const inverseKey = `${to.toUpperCase()}-${from.toUpperCase()}`;
    const inverse = FALLBACK_RATES[inverseKey];
    if (inverse) {
      const calculated = 1 / inverse;
      console.log(`[Exchange] Using inverse fallback: ${key} = ${calculated}`);
      return calculated;
    }

    throw new Error(`No exchange rate available for ${from} to ${to}`);
  }
}

export async function convertCurrency(
  amount: number,
  from: string,
  to: string,
): Promise<number> {
  const rate = await getExchangeRate(from, to);
  return Math.round(amount * rate);
}

export function getCachedRates(): RateCache[] {
  return Array.from(cache.values());
}

export function clearCache(): void {
  cache.clear();
}

// Cron job: refresh all cached rates
export async function refreshAllRates(): Promise<void> {
  const keys = Array.from(cache.keys());

  for (const key of keys) {
    const [from, to] = key.split("-");
    try {
      await getExchangeRate(from, to, true);
    } catch (error) {
      console.error(`[Exchange] Failed to refresh ${key}:`, error);
    }
  }
}
