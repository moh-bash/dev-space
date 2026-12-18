import { z } from 'zod';
import { fetchWithCache, type IntegrationResult } from '../client';

const NPM_TTL_MS = 60 * 60 * 1000;

const NpmSearchObjectSchema = z.object({
  package: z.object({
    name: z.string(),
    version: z.string(),
    description: z.string().optional().default(''),
    keywords: z.array(z.string()).optional().default([]),
    date: z.string().optional(),
    links: z
      .object({
        npm: z.string().optional(),
        homepage: z.string().optional(),
        repository: z.string().optional(),
      })
      .optional(),
  }),
  score: z
    .object({
      final: z.number(),
    })
    .optional(),
});

const NpmSearchResponseSchema = z.object({
  objects: z.array(NpmSearchObjectSchema),
  total: z.number().optional(),
});

export type NpmSearchResult = z.infer<typeof NpmSearchObjectSchema>;

const NpmLatestSchema = z.object({
  name: z.string(),
  version: z.string(),
  description: z.string().optional().default(''),
  license: z.union([z.string(), z.object({ type: z.string().optional() })]).optional(),
  homepage: z.string().optional(),
});

export type NpmLatestPackage = z.infer<typeof NpmLatestSchema>;

export async function searchNpmPackages(
  query: string,
  size = 12,
  forceRefresh = false,
): Promise<IntegrationResult<NpmSearchResult[]>> {
  const q = query.trim() || 'typescript';
  const url = `https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(q)}&size=${Math.min(size, 25)}`;
  const res = await fetchWithCache({
    key: `npm:search:${q}:${size}`,
    url,
    ttlMs: NPM_TTL_MS,
    schema: NpmSearchResponseSchema,
    forceRefresh,
  });
  return { ...res, data: res.data.objects };
}

export async function fetchNpmWatchedPackages(
  names: string[],
  forceRefresh = false,
): Promise<IntegrationResult<NpmLatestPackage[]>> {
  const cleanNames = names.map((n) => n.trim()).filter(Boolean).slice(0, 8);
  const results = await Promise.allSettled(
    cleanNames.map((name) =>
      fetchWithCache({
        key: `npm:pkg:${name}`,
        url: `https://registry.npmjs.org/${encodeURIComponent(name)}/latest`,
        ttlMs: NPM_TTL_MS,
        schema: NpmLatestSchema,
        forceRefresh,
      }),
    ),
  );

  const pkgs: NpmLatestPackage[] = [];
  let warning: string | undefined;
  let fetchedAt = Date.now();

  for (const r of results) {
    if (r.status === 'fulfilled') {
      pkgs.push(r.value.data);
      fetchedAt = Math.min(fetchedAt, r.value.fetchedAt);
      if (r.value.warning) warning = r.value.warning;
    }
  }

  if (pkgs.length === 0 && cleanNames.length > 0) {
    throw new Error('Unable to load npm package metadata.');
  }

  return {
    data: pkgs,
    fetchedAt,
    fromCache: false,
    isStale: Boolean(warning),
    warning,
  };
}
