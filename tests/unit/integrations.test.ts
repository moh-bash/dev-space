import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { backupRepo } from '@/src/database/repositories';
import { fetchWithCache, isAbortError } from '@/src/integrations/client';
import { fetchGitHubTrending } from '@/src/integrations/github';
import { searchNpmPackages } from '@/src/integrations/npm';
import { fetchPypiPackage } from '@/src/integrations/pypi';
import { fetchDevArticles } from '@/src/integrations/devto';

describe('API Integrations & Caching Client', () => {
  beforeEach(async () => {
    await backupRepo.clearAllLocalData(false);
    vi.restoreAllMocks();
  });

  it('caches validated responses and deduplicates concurrent in-flight requests', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ value: 42 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const schema = z.object({ value: z.number() });
    const [r1, r2] = await Promise.all([
      fetchWithCache({ key: 'test:dedupe', url: 'https://api.example.com/data', ttlMs: 60_000, schema }),
      fetchWithCache({ key: 'test:dedupe', url: 'https://api.example.com/data', ttlMs: 60_000, schema }),
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(r1.data.value).toBe(42);
    expect(r2.data.value).toBe(42);

    const cachedHit = await fetchWithCache({
      key: 'test:dedupe',
      url: 'https://api.example.com/data',
      ttlMs: 60_000,
      schema,
    });
    expect(cachedHit.fromCache).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('falls back to stale cached entry when network fails on forceRefresh', async () => {
    const schema = z.object({ message: z.string() });
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ message: 'cached ok' }), { status: 200 }),
    );
    await fetchWithCache({
      key: 'test:stale',
      url: 'https://api.example.com/stale',
      ttlMs: 60_000,
      schema,
    });

    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network down'));
    const fallback = await fetchWithCache({
      key: 'test:stale',
      url: 'https://api.example.com/stale',
      ttlMs: 60_000,
      schema,
      forceRefresh: true,
    });
    expect(fallback.fromCache).toBe(true);
    expect(fallback.isStale).toBe(true);
    expect(fallback.data.message).toBe('cached ok');
    expect(fallback.warning).toContain('Showing cached data');
  });

  it('cancels requests cleanly when AbortSignal aborts', async () => {
    const controller = new AbortController();
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            const err = new Error('Aborted');
            err.name = 'AbortError';
            reject(err);
          });
        }),
    );

    const promise = fetchWithCache({
      key: 'test:abort',
      url: 'https://api.example.com/slow',
      ttlMs: 60_000,
      schema: z.object({}),
      signal: controller.signal,
    });
    controller.abort();

    await expect(promise).rejects.toSatisfy((err) => isAbortError(err));
  });

  it('parses mocked GitHub, npm, PyPI, and DEV.to responses accurately', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('api.github.com')) {
        return new Response(
          JSON.stringify({
            total_count: 1,
            items: [
              {
                id: 101,
                name: 'devspace',
                full_name: 'octocat/devspace',
                html_url: 'https://github.com/octocat/devspace',
                description: 'Personal Developer OS',
                stargazers_count: 1200,
                forks_count: 80,
                language: 'TypeScript',
                owner: { login: 'octocat' },
              },
            ],
          }),
          { status: 200 },
        );
      }
      if (url.includes('registry.npmjs.org')) {
        return new Response(
          JSON.stringify({
            objects: [
              { package: { name: 'zustand', version: '5.1.0', description: 'State management' } },
            ],
          }),
          { status: 200 },
        );
      }
      if (url.includes('pypi.org')) {
        return new Response(
          JSON.stringify({
            info: { name: 'fastapi', version: '0.115.0', summary: 'FastAPI framework' },
          }),
          { status: 200 },
        );
      }
      if (url.includes('dev.to')) {
        return new Response(
          JSON.stringify([
            {
              id: 55,
              title: 'TypeScript 7 Notes',
              url: 'https://dev.to/example/ts',
              published_at: '2026-01-01T00:00:00Z',
              user: { name: 'Alice', username: 'alice' },
            },
          ]),
          { status: 200 },
        );
      }
      return new Response('{}', { status: 404 });
    });

    const gh = await fetchGitHubTrending('TypeScript', 5);
    expect(gh.data[0].full_name).toBe('octocat/devspace');

    const npm = await searchNpmPackages('zustand', 5);
    expect(npm.data[0].package.name).toBe('zustand');

    const pypi = await fetchPypiPackage('fastapi');
    expect(pypi.data.version).toBe('0.115.0');

    const dev = await fetchDevArticles({ tag: 'typescript', perPage: 5 });
    expect(dev.data[0].title).toBe('TypeScript 7 Notes');
  });
});
