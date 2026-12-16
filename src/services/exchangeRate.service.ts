import { env } from '../config/env';
import { ExchangeRateCache } from '../models/ExchangeRateCache';

export interface ExchangeRateSnapshot {
  baseCurrency: 'USD';
  rates: Record<string, number>;
  provider: string;
  fetchedAt: Date;
  providerUpdatedAt: string;
  isStale: boolean;
  staleWarning: string;
  cacheExpiresAt: Date;
  lastError: string;
}

interface MemoryRateCache {
  rates: Record<string, number>;
  provider: string;
  fetchedAt: Date;
  providerUpdatedAt: string;
  lastError: string;
}

let memoryCache: MemoryRateCache | null = null;
let inFlightRefresh: Promise<MemoryRateCache> | null = null;

function getProviderConfig(): { url: string; providerLabel: string } {
  if (env.EXCHANGE_RATE_API_URL) {
    let label = 'custom-exchange-api';
    try {
      label = new URL(env.EXCHANGE_RATE_API_URL).hostname;
    } catch {
      // Keep default sanitized label
    }
    return {
      url: env.EXCHANGE_RATE_API_URL,
      providerLabel: label,
    };
  }

  if (env.EXCHANGE_RATE_API_KEY) {
    return {
      url: `https://v6.exchangerate-api.com/v6/${encodeURIComponent(env.EXCHANGE_RATE_API_KEY)}/latest/USD`,
      providerLabel: 'exchangerate-api.com (v6)',
    };
  }

  return {
    url: 'https://open.er-api.com/v6/latest/USD',
    providerLabel: 'open.er-api.com',
  };
}

function mapToRecord(raw: unknown): Record<string, number> {
  const result: Record<string, number> = {};
  if (raw instanceof Map) {
    for (const [k, v] of raw.entries()) {
      const num = Number(v);
      if (typeof k === 'string' && Number.isFinite(num) && num > 0) {
        result[k.toUpperCase()] = num;
      }
    }
    return result;
  }

  if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      const num = Number(v);
      if (Number.isFinite(num) && num > 0) {
        result[k.toUpperCase()] = num;
      }
    }
  }
  return result;
}

async function loadCacheFromDb(): Promise<MemoryRateCache | null> {
  const doc = await ExchangeRateCache.findOne({ baseCurrency: 'USD' }).lean();
  if (!doc) return null;

  const rates = mapToRecord(doc.rates);
  if (Object.keys(rates).length === 0 || !doc.fetchedAt) {
    return null;
  }

  const parsed: MemoryRateCache = {
    rates: { ...rates, USD: 1 },
    provider: doc.provider || 'open.er-api.com',
    fetchedAt: new Date(doc.fetchedAt),
    providerUpdatedAt: doc.providerUpdatedAt || '',
    lastError: doc.lastError || '',
  };

  memoryCache = parsed;
  return parsed;
}

async function fetchLiveRatesFromProvider(): Promise<MemoryRateCache> {
  const { url, providerLabel } = getProviderConfig();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Exchange-rate provider returned HTTP ${response.status}`);
    }

    const payload = (await response.json()) as {
      result?: string;
      rates?: Record<string, unknown>;
      conversion_rates?: Record<string, unknown>;
      time_last_update_utc?: string;
      'error-type'?: string;
    };

    if (payload.result && payload.result !== 'success') {
      throw new Error(`Exchange-rate provider error: ${payload['error-type'] || payload.result}`);
    }

    const rawRates = payload.rates || payload.conversion_rates;
    const parsedRates = mapToRecord(rawRates);

    if (Object.keys(parsedRates).length < 5) {
      throw new Error('Exchange-rate provider returned an incomplete rates map.');
    }

    parsedRates.USD = 1;

    const now = new Date();
    const providerUpdatedAt = payload.time_last_update_utc || now.toUTCString();

    await ExchangeRateCache.findOneAndUpdate(
      { baseCurrency: 'USD' },
      {
        $set: {
          baseCurrency: 'USD',
          rates: parsedRates,
          provider: providerLabel,
          fetchedAt: now,
          providerUpdatedAt,
          lastAttemptAt: now,
          lastError: '',
        },
      },
      { upsert: true, new: true }
    );

    const fresh: MemoryRateCache = {
      rates: parsedRates,
      provider: providerLabel,
      fetchedAt: now,
      providerUpdatedAt,
      lastError: '',
    };

    memoryCache = fresh;
    return fresh;
  } finally {
    clearTimeout(timeout);
  }
}

async function recordRefreshError(errorMsg: string): Promise<void> {
  try {
    await ExchangeRateCache.updateOne(
      { baseCurrency: 'USD' },
      {
        $set: {
          lastAttemptAt: new Date(),
          lastError: errorMsg.slice(0, 300),
        },
      }
    );
  } catch {
    // Ignore secondary DB logging error
  }
}

function isCacheFresh(cache: MemoryRateCache, cacheDurationHours: number): boolean {
  const ttlMs = Math.max(1, cacheDurationHours) * 60 * 60 * 1000;
  return Date.now() - cache.fetchedAt.getTime() < ttlMs;
}

function buildSnapshot(
  cache: MemoryRateCache,
  cacheDurationHours: number,
  isStale: boolean,
  staleReason?: string
): ExchangeRateSnapshot {
  const ttlMs = Math.max(1, cacheDurationHours) * 60 * 60 * 1000;
  const cacheExpiresAt = new Date(cache.fetchedAt.getTime() + ttlMs);
  const formattedTime = cache.fetchedAt.toISOString();

  return {
    baseCurrency: 'USD',
    rates: cache.rates,
    provider: cache.provider,
    fetchedAt: cache.fetchedAt,
    providerUpdatedAt: cache.providerUpdatedAt,
    isStale,
    staleWarning: isStale
      ? `Live exchange rates are currently unavailable (${staleReason || 'provider unreachable'}). Using the latest valid cached rate from ${formattedTime}.`
      : '',
    cacheExpiresAt,
    lastError: cache.lastError,
  };
}

/**
 * Returns USD-based exchange rates using backend cache (memory + MongoDB).
 * - Never calls external provider when cache is within `cacheDurationHours` (unless `forceRefresh = true`).
 * - Deduplicates concurrent refreshes.
 * - Falls back to latest valid cached rates with `isStale = true` if live API fails.
 * - Returns `null` if no valid rates exist at all (never fabricates fake rates).
 */
export async function getExchangeRates(
  cacheDurationHours: number,
  options: { forceRefresh?: boolean } = {}
): Promise<{ snapshot: ExchangeRateSnapshot | null; error?: string }> {
  const { forceRefresh = false } = options;

  let cached = memoryCache;
  if (!cached) {
    cached = await loadCacheFromDb();
  }

  if (!forceRefresh && cached && isCacheFresh(cached, cacheDurationHours)) {
    return { snapshot: buildSnapshot(cached, cacheDurationHours, false) };
  }

  try {
    if (!inFlightRefresh) {
      inFlightRefresh = fetchLiveRatesFromProvider().finally(() => {
        inFlightRefresh = null;
      });
    }
    const fresh = await inFlightRefresh;
    return { snapshot: buildSnapshot(fresh, cacheDurationHours, false) };
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Unable to reach exchange-rate API';
    console.warn('[exchange-rates] Live refresh failed:', errorMsg);
    await recordRefreshError(errorMsg);

    // Try DB once more in case another worker updated it
    const fallback = cached || (await loadCacheFromDb());
    if (fallback) {
      const staleCopy: MemoryRateCache = { ...fallback, lastError: errorMsg };
      memoryCache = staleCopy;
      return {
        snapshot: buildSnapshot(staleCopy, cacheDurationHours, true, errorMsg),
        error: errorMsg,
      };
    }

    return {
      snapshot: null,
      error: errorMsg,
    };
  }
}

/**
 * Returns current cache status for admin monitoring without exposing any API secrets.
 */
export async function getExchangeRateAdminStatus(
  cacheDurationHours: number,
  trackedCurrencies: string[]
): Promise<{
  provider: string;
  hasApiKeyConfigured: boolean;
  hasCachedRates: boolean;
  fetchedAt: string | null;
  providerUpdatedAt: string;
  cacheExpiresAt: string | null;
  isStale: boolean;
  staleWarning: string;
  lastError: string;
  rates: Record<string, number>;
}> {
  const { providerLabel } = getProviderConfig();
  const { snapshot, error } = await getExchangeRates(cacheDurationHours, { forceRefresh: false });

  if (!snapshot) {
    return {
      provider: providerLabel,
      hasApiKeyConfigured: Boolean(env.EXCHANGE_RATE_API_KEY),
      hasCachedRates: false,
      fetchedAt: null,
      providerUpdatedAt: '',
      cacheExpiresAt: null,
      isStale: true,
      staleWarning:
        'Live exchange rates are currently unavailable and no valid cached rates exist yet.',
      lastError: error || 'Exchange rate provider unavailable.',
      rates: { USD: 1 },
    };
  }

  const filteredRates: Record<string, number> = { USD: 1 };
  for (const code of trackedCurrencies) {
    const upper = code.toUpperCase();
    if (typeof snapshot.rates[upper] === 'number') {
      filteredRates[upper] = snapshot.rates[upper];
    }
  }

  return {
    provider: snapshot.provider,
    hasApiKeyConfigured: Boolean(env.EXCHANGE_RATE_API_KEY),
    hasCachedRates: true,
    fetchedAt: snapshot.fetchedAt.toISOString(),
    providerUpdatedAt: snapshot.providerUpdatedAt,
    cacheExpiresAt: snapshot.cacheExpiresAt.toISOString(),
    isStale: snapshot.isStale,
    staleWarning: snapshot.staleWarning,
    lastError: snapshot.lastError || error || '',
    rates: filteredRates,
  };
}
