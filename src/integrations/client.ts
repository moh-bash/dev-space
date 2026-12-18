import type { ZodType } from 'zod';
import { cacheRepo } from '@/src/database/repositories';

export interface IntegrationResult<T> {
  data: T;
  fetchedAt: number;
  fromCache: boolean;
  isStale: boolean;
  warning?: string;
}

const inFlightRequests = new Map<string, Promise<IntegrationResult<unknown>>>();

async function fetchWithRetry(
  url: string,
  headers?: Record<string, string>,
  retries = 2,
): Promise<Response> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10_000);
    try {
      const response = await fetch(url, {
        headers,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        return response;
      }

      // Do not retry client / rate-limit errors
      if (response.status >= 400 && response.status < 500 && response.status !== 408) {
        return response;
      }

      lastError = new Error(`HTTP ${response.status} ${response.statusText}`);
    } catch (err) {
      clearTimeout(timeoutId);
      lastError = err;
    }

    if (attempt < retries) {
      const backoffMs = 400 * Math.pow(2, attempt);
      await new Promise((r) => setTimeout(r, backoffMs));
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Network request failed');
}

export async function fetchWithCache<T>(options: {
  key: string;
  url: string;
  ttlMs: number;
  schema: ZodType<T>;
  headers?: Record<string, string>;
  forceRefresh?: boolean;
}): Promise<IntegrationResult<T>> {
  const { key, url, ttlMs, schema, headers, forceRefresh = false } = options;

  const cached = await cacheRepo.get<T>(key);
  if (cached && !cached.isStale && !forceRefresh) {
    return {
      data: cached.data,
      fetchedAt: cached.fetchedAt,
      fromCache: true,
      isStale: false,
    };
  }

  const existingInFlight = inFlightRequests.get(key);
  if (existingInFlight) {
    return existingInFlight as Promise<IntegrationResult<T>>;
  }

  const requestPromise = (async (): Promise<IntegrationResult<T>> => {
    try {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        throw new Error('You are currently offline.');
      }

      const response = await fetchWithRetry(url, headers);
      if (!response.ok) {
        if (response.status === 403 || response.status === 429) {
          throw new Error(`API rate limit reached (${response.status}). Try again shortly.`);
        }
        throw new Error(`Request failed with status ${response.status}`);
      }

      const rawJson: unknown = await response.json();
      const parsed = schema.safeParse(rawJson);
      if (!parsed.success) {
        throw new Error(`Unexpected response format: ${parsed.error.issues[0]?.message ?? 'Validation error'}`);
      }

      await cacheRepo.set(key, parsed.data, ttlMs);
      return {
        data: parsed.data,
        fetchedAt: Date.now(),
        fromCache: false,
        isStale: false,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to reach remote API';
      if (cached) {
        return {
          data: cached.data,
          fetchedAt: cached.fetchedAt,
          fromCache: true,
          isStale: true,
          warning: `Showing cached data (${message})`,
        };
      }
      throw new Error(message);
    } finally {
      inFlightRequests.delete(key);
    }
  })();

  inFlightRequests.set(key, requestPromise as Promise<IntegrationResult<unknown>>);
  return requestPromise;
}
