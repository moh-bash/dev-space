import { z } from 'zod';
import { fetchWithCache, type IntegrationResult } from '../client';

const GITHUB_TTL_MS = 30 * 60 * 1000;

export const GitHubRepoSchema = z.object({
  id: z.number(),
  name: z.string(),
  full_name: z.string(),
  html_url: z.string(),
  description: z.string().nullable().optional(),
  stargazers_count: z.number(),
  forks_count: z.number(),
  language: z.string().nullable().optional(),
  topics: z.array(z.string()).optional().default([]),
  updated_at: z.string().optional(),
  owner: z.object({
    login: z.string(),
    avatar_url: z.string().optional(),
  }),
});

export type GitHubRepo = z.infer<typeof GitHubRepoSchema>;

const GitHubSearchResponseSchema = z.object({
  total_count: z.number(),
  items: z.array(GitHubRepoSchema),
});

export const GitHubReleaseSchema = z.object({
  id: z.number(),
  tag_name: z.string(),
  name: z.string().nullable().optional(),
  html_url: z.string(),
  published_at: z.string().nullable().optional(),
  prerelease: z.boolean().optional(),
  body: z.string().nullable().optional(),
});

export type GitHubRelease = z.infer<typeof GitHubReleaseSchema>;

export interface RepoReleaseEntry {
  repo: string;
  release: GitHubRelease;
}

const GITHUB_HEADERS = {
  Accept: 'application/vnd.github+json',
};

export async function fetchGitHubTrending(
  language = 'TypeScript',
  limit = 10,
  forceRefresh = false,
): Promise<IntegrationResult<GitHubRepo[]>> {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const langQuery = language && language !== 'All' ? `+language:${encodeURIComponent(language)}` : '';
  const query = `created:>${since}+stars:>20${langQuery}`;
  const url = `https://api.github.com/search/repositories?q=${query}&sort=stars&order=desc&per_page=${Math.min(limit, 25)}`;

  const res = await fetchWithCache({
    key: `gh:trending:${language}:${limit}`,
    url,
    ttlMs: GITHUB_TTL_MS,
    schema: GitHubSearchResponseSchema,
    headers: GITHUB_HEADERS,
    forceRefresh,
  });

  if (res.data.items.length === 0 && language !== 'All') {
    const fallbackUrl = `https://api.github.com/search/repositories?q=stars:>500${langQuery}&sort=stars&order=desc&per_page=${Math.min(limit, 25)}`;
    const fallback = await fetchWithCache({
      key: `gh:trending-fb:${language}:${limit}`,
      url: fallbackUrl,
      ttlMs: GITHUB_TTL_MS,
      schema: GitHubSearchResponseSchema,
      headers: GITHUB_HEADERS,
      forceRefresh,
    });
    return { ...fallback, data: fallback.data.items };
  }

  return { ...res, data: res.data.items };
}

export async function searchGitHubRepositories(
  query: string,
  language = 'All',
  sort: 'stars' | 'updated' | 'forks' = 'stars',
  limit = 12,
  forceRefresh = false,
): Promise<IntegrationResult<GitHubRepo[]>> {
  const trimmed = query.trim() || 'stars:>1000';
  const langPart = language && language !== 'All' ? ` language:${language}` : '';
  const fullQ = encodeURIComponent(`${trimmed}${langPart}`);
  const url = `https://api.github.com/search/repositories?q=${fullQ}&sort=${sort}&order=desc&per_page=${Math.min(limit, 25)}`;

  const res = await fetchWithCache({
    key: `gh:search:${trimmed}:${language}:${sort}:${limit}`,
    url,
    ttlMs: GITHUB_TTL_MS,
    schema: GitHubSearchResponseSchema,
    headers: GITHUB_HEADERS,
    forceRefresh,
  });

  return { ...res, data: res.data.items };
}

export async function fetchGitHubReleasesForRepos(
  repos: string[],
  forceRefresh = false,
): Promise<IntegrationResult<RepoReleaseEntry[]>> {
  const cleanRepos = repos.map((r) => r.trim()).filter((r) => /^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/.test(r)).slice(0, 6);

  const results = await Promise.allSettled(
    cleanRepos.map(async (repo) => {
      const res = await fetchWithCache({
        key: `gh:release:${repo}`,
        url: `https://api.github.com/repos/${repo}/releases?per_page=2`,
        ttlMs: GITHUB_TTL_MS,
        schema: z.array(GitHubReleaseSchema),
        headers: GITHUB_HEADERS,
        forceRefresh,
      });
      return { repo, res };
    }),
  );

  const entries: RepoReleaseEntry[] = [];
  let latestFetchedAt = Date.now();
  let anyWarning: string | undefined;

  for (const item of results) {
    if (item.status === 'fulfilled') {
      const first = item.value.res.data[0];
      if (first) {
        entries.push({ repo: item.value.repo, release: first });
      }
      latestFetchedAt = Math.min(latestFetchedAt, item.value.res.fetchedAt);
      if (item.value.res.warning) {
        anyWarning = item.value.res.warning;
      }
    }
  }

  if (entries.length === 0 && cleanRepos.length > 0) {
    throw new Error('Could not load releases from GitHub. Rate limit may have been reached.');
  }

  entries.sort((a, b) => {
    const da = a.release.published_at ? Date.parse(a.release.published_at) : 0;
    const db = b.release.published_at ? Date.parse(b.release.published_at) : 0;
    return db - da;
  });

  return {
    data: entries,
    fetchedAt: latestFetchedAt,
    fromCache: false,
    isStale: Boolean(anyWarning),
    warning: anyWarning,
  };
}
