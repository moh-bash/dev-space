import React, { useEffect, useRef, useState } from 'react';
import {
  BookmarkPlus,
  ExternalLink,
  GitFork,
  MessageSquare,
  RefreshCw,
  Search,
  Star,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import {
  fetchGitHubReleasesForRepos,
  fetchGitHubTrending,
  searchGitHubRepositories,
  type GitHubRepo,
  type RepoReleaseEntry,
} from '@/src/integrations/github';
import { fetchHackerNewsStories, type HackerNewsItem } from '@/src/integrations/hacker-news';
import { fetchDevArticles, type DevArticle } from '@/src/integrations/devto';
import { searchNpmPackages, type NpmSearchResult } from '@/src/integrations/npm';
import { fetchPypiPackage, type PypiPackageInfo } from '@/src/integrations/pypi';
import { savedPkgRepo, savedRepoRepo } from '@/src/database/repositories';
import { sanitizeExternalUrl } from '@/src/lib/security';
import { useAppStore } from '@/src/stores/appStore';
import { Button, EmptyState, ErrorState, Input, SkeletonRows } from '@/src/components/ui/Primitives';

type HubTab = 'trending' | 'releases' | 'repos' | 'hackernews' | 'devto' | 'npm' | 'pypi';

const TECH_FILTERS = [
  'All',
  'TypeScript',
  'JavaScript',
  'React',
  'Next.js',
  'Vue',
  'Node.js',
  'Python',
  'Rust',
  'Go',
  'Java',
];

const RELEASE_REPOS = [
  'facebook/react',
  'vercel/next.js',
  'vitejs/vite',
  'microsoft/TypeScript',
  'tailwindlabs/tailwindcss',
  'astral-sh/ruff',
];

export const DeveloperHubView: React.FC = () => {
  const addToast = useAppStore((s) => s.addToast);
  const defaultLang = useAppStore((s) => s.preferences.defaultLanguageFilter);

  const [tab, setTab] = useState<HubTab>('trending');
  const [techFilter, setTechFilter] = useState<string>(defaultLang || 'TypeScript');

  const [trendingRepos, setTrendingRepos] = useState<GitHubRepo[]>([]);
  const [releases, setReleases] = useState<RepoReleaseEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState('state management');
  const [searchRepos, setSearchRepos] = useState<GitHubRepo[]>([]);
  const [hnStories, setHnStories] = useState<HackerNewsItem[]>([]);
  const [devArticles, setDevArticles] = useState<DevArticle[]>([]);
  const [npmQuery, setNpmQuery] = useState('react');
  const [npmResults, setNpmResults] = useState<NpmSearchResult[]>([]);
  const [pypiQuery, setPypiQuery] = useState('fastapi');
  const [pypiPkg, setPypiPkg] = useState<PypiPackageInfo | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestSeqRef = useRef(0);

  const loadActiveTab = async (force = false) => {
    const seq = ++requestSeqRef.current;
    setLoading(true);
    setError(null);
    try {
      if (tab === 'trending') {
        const ghLang =
          ['React', 'Next.js', 'Vue', 'Node.js'].includes(techFilter) ? 'TypeScript' : techFilter;
        const res = await fetchGitHubTrending(ghLang, 15, force);
        if (seq !== requestSeqRef.current) return;
        setTrendingRepos(res.data);
      } else if (tab === 'releases') {
        const res = await fetchGitHubReleasesForRepos(RELEASE_REPOS, force);
        if (seq !== requestSeqRef.current) return;
        setReleases(res.data);
      } else if (tab === 'repos') {
        const ghLang =
          ['React', 'Next.js', 'Vue', 'Node.js'].includes(techFilter) ? 'All' : techFilter;
        const q = ['React', 'Next.js', 'Vue', 'Node.js'].includes(techFilter)
          ? `${searchQuery} ${techFilter}`
          : searchQuery;
        const res = await searchGitHubRepositories(q, ghLang, 'stars', 15, force);
        if (seq !== requestSeqRef.current) return;
        setSearchRepos(res.data);
      } else if (tab === 'hackernews') {
        const res = await fetchHackerNewsStories('top', 20, force);
        if (seq !== requestSeqRef.current) return;
        setHnStories(res.data);
      } else if (tab === 'devto') {
        const tag = techFilter === 'All' ? 'webdev' : techFilter.toLowerCase().replace('.', '');
        const res = await fetchDevArticles({ tag, perPage: 15 }, force);
        if (seq !== requestSeqRef.current) return;
        setDevArticles(res.data);
      } else if (tab === 'npm') {
        const q = techFilter !== 'All' && npmQuery === 'react' ? techFilter : npmQuery;
        const res = await searchNpmPackages(q, 15, force);
        if (seq !== requestSeqRef.current) return;
        setNpmResults(res.data);
      } else if (tab === 'pypi') {
        const res = await fetchPypiPackage(pypiQuery, force);
        if (seq !== requestSeqRef.current) return;
        setPypiPkg(res.data);
      }
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      setError(err instanceof Error ? err.message : 'Unable to load external feed');
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    void loadActiveTab(false);
    return () => {
      requestSeqRef.current += 1;
    };
  }, [tab, techFilter]);

  const saveRepo = async (repo: GitHubRepo) => {
    await savedRepoRepo.save({
      fullName: repo.full_name,
      name: repo.name,
      owner: repo.owner.login,
      description: repo.description ?? '',
      htmlUrl: sanitizeExternalUrl(repo.html_url),
      language: repo.language ?? 'Unknown',
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      topics: repo.topics ?? [],
    });
    addToast({ title: 'Repository saved to Library', description: repo.full_name, variant: 'success' });
  };

  const saveNpmPkg = async (item: NpmSearchResult) => {
    await savedPkgRepo.save({
      ecosystem: 'npm',
      name: item.package.name,
      version: item.package.version,
      description: item.package.description,
      homepageUrl: item.package.links?.homepage ?? item.package.links?.npm,
      repositoryUrl: item.package.links?.repository,
    });
    addToast({ title: 'npm package saved to Library', description: item.package.name, variant: 'success' });
  };

  const savePypiPkg = async (pkg: PypiPackageInfo) => {
    await savedPkgRepo.save({
      ecosystem: 'pypi',
      name: pkg.name,
      version: pkg.version,
      description: pkg.summary ?? '',
      homepageUrl: pkg.project_url ?? pkg.home_page ?? undefined,
    });
    addToast({ title: 'PyPI package saved to Library', description: pkg.name, variant: 'success' });
  };

  const renderRepoGrid = (repos: GitHubRepo[]) => (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
      {repos.map((repo) => (
        <article
          key={repo.id}
          className="flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4"
        >
          <div>
            <div className="flex items-start justify-between gap-2">
              <a
                href={sanitizeExternalUrl(repo.html_url)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-display text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
              >
                <span className="break-all">{repo.full_name}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
              </a>
              <button
                type="button"
                onClick={() => void saveRepo(repo)}
                aria-label={`Save ${repo.full_name}`}
                className="rounded-[var(--radius-control)] p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-primary)] cursor-pointer"
              >
                <BookmarkPlus className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              {repo.description || 'No repository description provided.'}
            </p>
          </div>

          <div className="mt-4 flex items-center gap-3 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)] tabular-nums">
            {repo.language && <span>{repo.language}</span>}
            {repo.language && <span aria-hidden="true">·</span>}
            <span className="inline-flex items-center gap-1">
              <Star className="h-3.5 w-3.5 text-[var(--status-warning)]" />
              {repo.stargazers_count.toLocaleString()}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <GitFork className="h-3.5 w-3.5" />
              {repo.forks_count.toLocaleString()}
            </span>
          </div>
        </article>
      ))}
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Header & Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">Developer Hub</h1>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            Discover public repositories, releases, technical feeds, and packages.
          </p>
        </div>
        <Button size="sm" variant="secondary" onClick={() => void loadActiveTab(true)} disabled={loading}>
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Feed
        </Button>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] p-1">
        {(
          [
            { id: 'trending', label: 'GitHub Trending' },
            { id: 'releases', label: 'Latest Releases' },
            { id: 'repos', label: 'Repo Search' },
            { id: 'hackernews', label: 'Hacker News' },
            { id: 'devto', label: 'DEV Articles' },
            { id: 'npm', label: 'npm Packages' },
            { id: 'pypi', label: 'PyPI Packages' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-[calc(var(--radius-control)-2px)] px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              tab === item.id
                ? 'bg-[var(--bg-card)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Technology Filter Bar */}
      {(tab === 'trending' || tab === 'repos' || tab === 'devto' || tab === 'npm') && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-medium text-[var(--text-muted)]">Filter:</span>
          {TECH_FILTERS.map((tech) => (
            <button
              key={tech}
              type="button"
              onClick={() => setTechFilter(tech)}
              className={`rounded-[var(--radius-control)] px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                techFilter === tech
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tech}
            </button>
          ))}
        </div>
      )}

      {/* Search bar for Repo / npm / PyPI */}
      {tab === 'repos' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadActiveTab(true);
          }}
          className="flex max-w-xl gap-2"
        >
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search GitHub repositories..."
          />
          <Button type="submit" variant="primary">
            <Search className="h-4 w-4" />
            Search
          </Button>
        </form>
      )}

      {tab === 'npm' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadActiveTab(true);
          }}
          className="flex max-w-xl gap-2"
        >
          <Input
            value={npmQuery}
            onChange={(e) => setNpmQuery(e.target.value)}
            placeholder="Search npm packages (e.g. zustand, vite, zod)..."
          />
          <Button type="submit" variant="primary">
            <Search className="h-4 w-4" />
            Search
          </Button>
        </form>
      )}

      {tab === 'pypi' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadActiveTab(true);
          }}
          className="flex max-w-xl gap-2"
        >
          <Input
            value={pypiQuery}
            onChange={(e) => setPypiQuery(e.target.value)}
            placeholder="Exact PyPI package name (e.g. fastapi, pydantic, httpx)..."
          />
          <Button type="submit" variant="primary">
            <Search className="h-4 w-4" />
            Inspect
          </Button>
        </form>
      )}

      {/* Feed Content */}
      {loading ? (
        <div className="rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4">
          <SkeletonRows rows={6} />
        </div>
      ) : error ? (
        <div className="rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-6">
          <ErrorState message={error} onRetry={() => void loadActiveTab(true)} />
        </div>
      ) : tab === 'trending' ? (
        trendingRepos.length > 0 ? (
          renderRepoGrid(trendingRepos)
        ) : (
          <EmptyState title="No trending repositories" description="Try broadening your language filter." />
        )
      ) : tab === 'repos' ? (
        searchRepos.length > 0 ? (
          renderRepoGrid(searchRepos)
        ) : (
          <EmptyState title="No matching repositories" description="Enter a different search query." />
        )
      ) : tab === 'releases' ? (
        <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)]">
          {releases.map(({ repo, release }) => (
            <div key={`${repo}-${release.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <a
                  href={sanitizeExternalUrl(release.html_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
                >
                  <span>{repo}</span>
                  <span className="font-mono text-xs text-[var(--accent-cyan)]">{release.tag_name}</span>
                  <ExternalLink className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                </a>
                {release.name && (
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{release.name}</p>
                )}
              </div>
              {release.published_at && (
                <span className="text-xs text-[var(--text-muted)] tabular-nums">
                  {formatDistanceToNow(new Date(release.published_at), { addSuffix: true })}
                </span>
              )}
            </div>
          ))}
        </div>
      ) : tab === 'hackernews' ? (
        <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)]">
          {hnStories.map((story, idx) => (
            <div key={story.id} className="flex items-start justify-between gap-4 p-4">
              <div className="min-w-0">
                <a
                  href={sanitizeExternalUrl(story.url || `https://news.ycombinator.com/item?id=${story.id}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
                >
                  <span className="mr-2 font-mono text-xs text-[var(--text-muted)] tabular-nums">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  {story.title}
                </a>
                <div className="mt-1 flex items-center gap-2 text-xs text-[var(--text-muted)] tabular-nums">
                  <span>{story.score} points</span>
                  <span aria-hidden="true">·</span>
                  <span>by {story.by}</span>
                  <span aria-hidden="true">·</span>
                  <a
                    href={`https://news.ycombinator.com/item?id=${story.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                  >
                    <MessageSquare className="h-3 w-3" />
                    {story.descendants} comments
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : tab === 'devto' ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {devArticles.map((article) => (
            <a
              key={article.id}
              href={sanitizeExternalUrl(article.url)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4 hover:border-[var(--accent-primary)]/60 transition-colors"
            >
              <div>
                <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  {article.title}
                </h3>
                {article.description && (
                  <p className="mt-1.5 line-clamp-2 text-xs text-[var(--text-secondary)]">
                    {article.description}
                  </p>
                )}
              </div>
              <div className="mt-3 flex items-center gap-2 text-xs text-[var(--text-muted)] tabular-nums">
                <span>{article.user.name}</span>
                <span aria-hidden="true">·</span>
                <span>{article.reading_time_minutes} min read</span>
                <span aria-hidden="true">·</span>
                <span>{article.positive_reactions_count} reactions</span>
              </div>
            </a>
          ))}
        </div>
      ) : tab === 'npm' ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {npmResults.map((item) => (
            <article
              key={item.package.name}
              className="flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <a
                    href={sanitizeExternalUrl(
                      item.package.links?.npm ?? `https://www.npmjs.com/package/${item.package.name}`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-display text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
                  >
                    {item.package.name}
                  </a>
                  <button
                    type="button"
                    onClick={() => void saveNpmPkg(item)}
                    aria-label={`Save ${item.package.name}`}
                    className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer"
                  >
                    <BookmarkPlus className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-1.5 line-clamp-2 text-xs text-[var(--text-secondary)]">
                  {item.package.description || 'No description provided.'}
                </p>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)] tabular-nums">
                <span className="font-mono text-[var(--accent-cyan)]">v{item.package.version}</span>
                {item.package.date && (
                  <span>{formatDistanceToNow(new Date(item.package.date), { addSuffix: true })}</span>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : pypiPkg ? (
        <div className="rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-3">
                <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">{pypiPkg.name}</h2>
                <span className="font-mono text-sm text-[var(--accent-cyan)] tabular-nums">
                  {pypiPkg.version}
                </span>
              </div>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">{pypiPkg.summary}</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => void savePypiPkg(pypiPkg)}>
                <BookmarkPlus className="h-3.5 w-3.5" />
                Save to Library
              </Button>
              <a
                href={sanitizeExternalUrl(pypiPkg.project_url ?? `https://pypi.org/project/${pypiPkg.name}/`)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button size="sm" variant="primary">
                  Open PyPI
                  <ExternalLink className="h-3.5 w-3.5" />
                </Button>
              </a>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-4 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
            {pypiPkg.author && <span>Author: {pypiPkg.author}</span>}
            {pypiPkg.license && <span>License: {pypiPkg.license}</span>}
            {pypiPkg.requires_python && <span className="font-mono">Python {pypiPkg.requires_python}</span>}
          </div>
        </div>
      ) : null}
    </div>
  );
};
