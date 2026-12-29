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

export const GitHubUserProfileSchema = z.object({
  login: z.string(),
  id: z.number(),
  avatar_url: z.string(),
  html_url: z.string(),
  name: z.string().nullable().optional(),
  company: z.string().nullable().optional(),
  blog: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  bio: z.string().nullable().optional(),
  twitter_username: z.string().nullable().optional(),
  public_repos: z.number(),
  public_gists: z.number().optional().default(0),
  followers: z.number(),
  following: z.number(),
  created_at: z.string().optional(),
});

export type GitHubUserProfile = z.infer<typeof GitHubUserProfileSchema>;

export function sanitizeGitHubUsername(raw: string): string {
  return raw.trim().replace(/^@+/, '').replace(/^https?:\/\/(www\.)?github\.com\//i, '').replace(/\/.*$/, '');
}

export function isValidGitHubUsername(raw: string): boolean {
  const clean = sanitizeGitHubUsername(raw);
  return /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(clean);
}

export interface LanguageStat {
  language: string;
  count: number;
  percent: number;
  color: string;
}

const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: '#3178C6',
  JavaScript: '#F1E05A',
  Python: '#3572A5',
  Rust: '#DEA584',
  Go: '#00ADD8',
  Java: '#B07219',
  'C#': '#178600',
  'C++': '#F34B7D',
  C: '#555555',
  HTML: '#E34C26',
  CSS: '#563D7C',
  Vue: '#41B883',
  Dart: '#00B4AB',
  Kotlin: '#A97BFF',
  Swift: '#F05138',
  PHP: '#4F5D95',
  Ruby: '#701516',
  Shell: '#89E051',
};

export function computeLanguageBreakdown(repos: GitHubRepo[]): LanguageStat[] {
  const counts = new Map<string, number>();
  let total = 0;
  for (const repo of repos) {
    if (!repo.language) continue;
    counts.set(repo.language, (counts.get(repo.language) ?? 0) + 1);
    total += 1;
  }
  if (total === 0) return [];
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([language, count]) => ({
      language,
      count,
      percent: Math.round((count / total) * 100),
      color: LANGUAGE_COLORS[language] ?? '#94A3B8',
    }));
}

export async function fetchGitHubUserProfile(
  username: string,
  forceRefresh = false,
): Promise<IntegrationResult<GitHubUserProfile>> {
  const clean = sanitizeGitHubUsername(username);
  if (!isValidGitHubUsername(clean)) {
    throw new Error('Please enter a valid GitHub username.');
  }
  return fetchWithCache({
    key: `gh:user:${clean.toLowerCase()}`,
    url: `https://api.github.com/users/${encodeURIComponent(clean)}`,
    ttlMs: GITHUB_TTL_MS,
    schema: GitHubUserProfileSchema,
    headers: GITHUB_HEADERS,
    forceRefresh,
  });
}

export async function fetchGitHubUserRepos(
  username: string,
  limit = 12,
  forceRefresh = false,
): Promise<IntegrationResult<GitHubRepo[]>> {
  const clean = sanitizeGitHubUsername(username);
  if (!isValidGitHubUsername(clean)) {
    throw new Error('Please enter a valid GitHub username.');
  }
  const perPage = Math.min(30, Math.max(1, limit));
  return fetchWithCache({
    key: `gh:user-repos:${clean.toLowerCase()}:${perPage}`,
    url: `https://api.github.com/users/${encodeURIComponent(clean)}/repos?sort=updated&per_page=${perPage}`,
    ttlMs: GITHUB_TTL_MS,
    schema: z.array(GitHubRepoSchema),
    headers: GITHUB_HEADERS,
    forceRefresh,
  });
}

