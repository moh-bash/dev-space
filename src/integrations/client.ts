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

export function isAbortError(error: unknown): boolean {
  return (
    (error instanceof DOMException && error.name === 'AbortError') ||
    (error instanceof Error && (error.name === 'AbortError' || error.message === 'Request aborted'))
  );
}

function createAbortError(): Error {
  const err = new Error('Request aborted');
  err.name = 'AbortError';
  return err;
}

function raceWithSignal<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(createAbortError());
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(createAbortError());
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (val) => {
        signal.removeEventListener('abort', onAbort);
        resolve(val);
      },
      (err) => {
        signal.removeEventListener('abort', onAbort);
        reject(err);
      },
    );
  });
}

async function fetchWithRetry(
  url: string,
  headers?: Record<string, string>,
  retries = 2,
  externalSignal?: AbortSignal,
): Promise<Response> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    if (externalSignal?.aborted) {
      throw createAbortError();
    }

    const controller = new AbortController();
    const onExternalAbort = () => controller.abort();
    externalSignal?.addEventListener('abort', onExternalAbort, { once: true });
    const timeoutId = setTimeout(() => controller.abort(), 10_000);

    try {
      const response = await fetch(url, {
        headers,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      externalSignal?.removeEventListener('abort', onExternalAbort);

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
      externalSignal?.removeEventListener('abort', onExternalAbort);
      if (externalSignal?.aborted) {
        throw createAbortError();
      }
      lastError = err;
    }

    if (attempt < retries) {
      const backoffMs = 400 * Math.pow(2, attempt);
      await raceWithSignal(new Promise((r) => setTimeout(r, backoffMs)), externalSignal);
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
  signal?: AbortSignal;
}): Promise<IntegrationResult<T>> {
  const { key, url, ttlMs, schema, headers, forceRefresh = false, signal } = options;

  if (signal?.aborted) {
    throw createAbortError();
  }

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
    return raceWithSignal(existingInFlight as Promise<IntegrationResult<T>>, signal);
  }

  const requestPromise = (async (): Promise<IntegrationResult<T>> => {
    try {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        throw new Error('You are currently offline.');
      }

      const response = await fetchWithRetry(url, headers, 2, signal);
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
      if (isAbortError(error)) {
        throw error;
      }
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
  // Prevent unhandled rejection if caller aborts via signal before requestPromise settles
  requestPromise.catch(() => undefined);
  return raceWithSignal(requestPromise, signal);
}
