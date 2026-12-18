import React, { useEffect, useState } from 'react';
import { BookmarkPlus, ExternalLink, GitFork, Star } from 'lucide-react';
import { fetchGitHubTrending, type GitHubRepo } from '@/src/integrations/github';
import { savedRepoRepo } from '@/src/database/repositories';
import { sanitizeExternalUrl } from '@/src/lib/security';
import { useAppStore } from '@/src/stores/appStore';
import { EmptyState, ErrorState, SkeletonRows } from '@/src/components/ui/Primitives';
import type { WidgetProps } from '@/src/types';

interface GitHubTrendingSettings extends Record<string, unknown> {
  language?: string;
  limit?: number;
}

const LANGUAGES = ['All', 'TypeScript', 'JavaScript', 'Python', 'Rust', 'Go', 'Java'];

export const GitHubTrendingWidget: React.FC<WidgetProps<GitHubTrendingSettings>> = ({
  settings,
  onUpdateSettings,
  refreshSignal,
}) => {
  const language = settings.language ?? 'TypeScript';
  const limit = Number(settings.limit ?? 6);
  const addToast = useAppStore((s) => s.addToast);

  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | undefined>();

  const load = async (force = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchGitHubTrending(language, limit, force);
      setRepos(res.data);
      setWarning(res.warning);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'GitHub API unavailable');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(refreshSignal > 0);
  }, [language, limit, refreshSignal]);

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
    addToast({ title: 'Saved to Library', description: repo.full_name, variant: 'success' });
  };

  return (
    <div className="flex h-full flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <select
          value={language}
          onChange={(e) => onUpdateSettings({ language: e.target.value })}
          aria-label="Filter trending language"
          className="h-7 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs text-[var(--text-primary)]"
        >
          {LANGUAGES.map((lang) => (
            <option key={lang} value={lang}>
              {lang}
            </option>
          ))}
        </select>
        {warning && <span className="truncate text-[11px] text-[var(--status-warning)]">{warning}</span>}
      </div>

      {loading && repos.length === 0 ? (
        <SkeletonRows rows={4} />
      ) : error && repos.length === 0 ? (
        <ErrorState message={error} onRetry={() => void load(true)} />
      ) : repos.length === 0 ? (
        <EmptyState title="No repositories found" description="Try selecting another language." />
      ) : (
        <div className="divide-y divide-[var(--border-subtle)] overflow-y-auto">
          {repos.map((repo) => (
            <div key={repo.id} className="flex items-start justify-between gap-2 py-2.5 first:pt-0">
              <div className="min-w-0 flex-1">
                <a
                  href={sanitizeExternalUrl(repo.html_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
                >
                  <span className="truncate">{repo.full_name}</span>
                  <ExternalLink className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                </a>
                {repo.description && (
                  <p className="mt-0.5 line-clamp-2 text-xs text-[var(--text-secondary)]">
                    {repo.description}
                  </p>
                )}
                <div className="mt-1 flex items-center gap-2 text-[11px] text-[var(--text-muted)] tabular-nums">
                  {repo.language && <span>{repo.language}</span>}
                  {repo.language && <span aria-hidden="true">·</span>}
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-3 w-3 text-[var(--status-warning)]" />
                    {repo.stargazers_count.toLocaleString()}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <GitFork className="h-3 w-3" />
                    {repo.forks_count.toLocaleString()}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleSave(repo)}
                title="Save repository to Library"
                aria-label={`Save ${repo.full_name}`}
                className="shrink-0 rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-secondary)] hover:text-[var(--accent-primary)] cursor-pointer"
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
