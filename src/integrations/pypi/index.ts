import { z } from 'zod';
import { fetchWithCache, type IntegrationResult } from '../client';

const PYPI_TTL_MS = 60 * 60 * 1000;

export const PypiResponseSchema = z.object({
  info: z.object({
    name: z.string(),
    version: z.string(),
    summary: z.string().nullable().optional(),
    author: z.string().nullable().optional(),
    license: z.string().nullable().optional(),
    home_page: z.string().nullable().optional(),
    project_url: z.string().nullable().optional(),
    package_url: z.string().nullable().optional(),
    requires_python: z.string().nullable().optional(),
    project_urls: z.record(z.string(), z.string()).nullable().optional(),
  }),
});

export type PypiPackageInfo = z.infer<typeof PypiResponseSchema>['info'];

export async function fetchPypiPackage(
  packageName: string,
  forceRefresh = false,
): Promise<IntegrationResult<PypiPackageInfo>> {
  const clean = packageName.trim().toLowerCase();
  if (!clean) {
    throw new Error('Please enter a PyPI package name.');
  }
  const url = `https://pypi.org/pypi/${encodeURIComponent(clean)}/json`;
  const res = await fetchWithCache({
    key: `pypi:pkg:${clean}`,
    url,
    ttlMs: PYPI_TTL_MS,
    schema: PypiResponseSchema,
    forceRefresh,
  });
  return { ...res, data: res.data.info };
}

export async function fetchPypiPackagesBatch(
  names: string[],
  forceRefresh = false,
): Promise<IntegrationResult<PypiPackageInfo[]>> {
  const cleanNames = names.map((n) => n.trim().toLowerCase()).filter(Boolean).slice(0, 6);
  const settled = await Promise.allSettled(
    cleanNames.map((name) => fetchPypiPackage(name, forceRefresh)),
  );
  const items: PypiPackageInfo[] = [];
  let fetchedAt = Date.now();
  let warning: string | undefined;

  for (const s of settled) {
    if (s.status === 'fulfilled') {
      items.push(s.value.data);
      fetchedAt = Math.min(fetchedAt, s.value.fetchedAt);
      if (s.value.warning) warning = s.value.warning;
    }
  }

  if (items.length === 0 && cleanNames.length > 0) {
    throw new Error('Unable to fetch PyPI package details.');
  }

  return {
    data: items,
    fetchedAt,
    fromCache: false,
    isStale: Boolean(warning),
    warning,
  };
}
