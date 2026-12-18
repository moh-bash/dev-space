import React, { useEffect, useState } from 'react';
import { BookmarkPlus, Search, Star } from 'lucide-react';
import { searchGitHubRepositories, type GitHubRepo } from '@/src/integrations/github';
import { savedRepoRepo } from '@/src/database/repositories';
import { sanitizeExternalUrl } from '@/src/lib/security';
import { useAppStore } from '@/src/stores/appStore';
import { EmptyState, ErrorState, SkeletonRows } from '@/src/components/ui/Primitives';
import type { WidgetProps } from '@/src/types';

interface GitHubSearchSettings extends Record<string, unknown> {
  lastQuery?: string;
}

export const GitHubSearchWidget: React.FC<WidgetProps<GitHubSearchSettings>> = ({
  settings,
  onUpdateSettings,
  refreshSignal,
}) => {
  const [query, setQuery] = useState(settings.lastQuery ?? 'zustand');
  const [results, setResults] = useState<GitHubRepo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const addToast = useAppStore((s) => s.addToast);

  const runSearch = async (q: string, force = false) => {
    if (!q.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await searchGitHubRepositories(q, 'All', 'stars', 6, force);
      setResults(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'GitHub search failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runSearch(query, refreshSignal > 0);
  }, [refreshSignal]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({ lastQuery: query });
    void runSearch(query, true);
  };

  const handleSave = async (repo: GitHubRepo) => {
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
    addToast({ title: 'Repository saved', description: repo.full_name, variant: 'success' });
  };

  return (
    <div className="flex h-full flex-col gap-2.5">
      <form onSubmit={handleSubmit} className="flex gap-1.5">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2 top-2 h-3.5 w-3.5 text-[var(--text-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search GitHub repositories..."
            className="h-7 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] pl-7 pr-2 text-xs text-[var(--text-primary)] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="h-7 rounded-[var(--radius-control)] bg-[var(--accent-primary)] px-2.5 text-xs font-medium text-white cursor-pointer"
        >
          Search
        </button>
      </form>

      {loading && results.length === 0 ? (
        <SkeletonRows rows={4} />
      ) : error && results.length === 0 ? (
        <ErrorState message={error} onRetry={() => void runSearch(query, true)} />
      ) : results.length === 0 ? (
        <EmptyState title="No repositories" description="Enter a keyword to search public repositories." />
      ) : (
        <div className="divide-y divide-[var(--border-subtle)] overflow-y-auto">
          {results.map((repo) => (
            <div key={repo.id} className="flex items-start justify-between gap-2 py-2 first:pt-0">
              <div className="min-w-0 flex-1">
                <a
                  href={sanitizeExternalUrl(repo.html_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block truncate text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
                >
                  {repo.full_name}
                </a>
                <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[var(--text-muted)] tabular-nums">
                  {repo.language && <span>{repo.language}</span>}
                  {repo.language && <span aria-hidden="true">·</span>}
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-3 w-3 text-[var(--status-warning)]" />
                    {repo.stargazers_count.toLocaleString()}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleSave(repo)}
                aria-label={`Save ${repo.full_name}`}
                className="shrink-0 rounded p-1 text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
