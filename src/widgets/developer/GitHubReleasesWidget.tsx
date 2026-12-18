import React, { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { fetchGitHubReleasesForRepos, type RepoReleaseEntry } from '@/src/integrations/github';
import { sanitizeExternalUrl } from '@/src/lib/security';
import { EmptyState, ErrorState, SkeletonRows } from '@/src/components/ui/Primitives';
import type { WidgetProps, WidgetSettingsProps } from '@/src/types';

interface ReleasesSettings extends Record<string, unknown> {
  repos?: string[];
}

const DEFAULT_REPOS = ['facebook/react', 'vitejs/vite', 'microsoft/TypeScript', 'tailwindlabs/tailwindcss'];

export const GitHubReleasesWidget: React.FC<WidgetProps<ReleasesSettings>> = ({
  settings,
  refreshSignal,
}) => {
  const repos = Array.isArray(settings.repos) && settings.repos.length > 0 ? settings.repos : DEFAULT_REPOS;
  const [entries, setEntries] = useState<RepoReleaseEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async (force = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchGitHubReleasesForRepos(repos, force);
      setEntries(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch releases');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(refreshSignal > 0);
  }, [repos.join(','), refreshSignal]);

  if (loading && entries.length === 0) return <SkeletonRows rows={4} />;
  if (error && entries.length === 0) return <ErrorState message={error} onRetry={() => void load(true)} />;
  if (entries.length === 0) {
    return <EmptyState title="No releases tracked" description="Configure repositories in widget settings." />;
  }

  return (
    <div className="divide-y divide-[var(--border-subtle)] overflow-y-auto">
      {entries.map(({ repo, release }) => (
        <a
          key={`${repo}-${release.id}`}
          href={sanitizeExternalUrl(release.html_url)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-2 py-2.5 first:pt-0 hover:text-[var(--accent-primary)]"
        >
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-[var(--text-primary)]">{repo}</p>
            <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
              <span className="font-mono text-[var(--accent-cyan)]">{release.tag_name}</span>
              {release.published_at && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{formatDistanceToNow(new Date(release.published_at), { addSuffix: true })}</span>
                </>
              )}
            </div>
          </div>
          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
        </a>
      ))}
    </div>
  );
};

export const GitHubReleasesSettingsPanel: React.FC<WidgetSettingsProps<ReleasesSettings>> = ({
  settings,
  onChange,
}) => {
  const value = (Array.isArray(settings.repos) ? settings.repos : DEFAULT_REPOS).join('\n');
  return (
    <div className="space-y-2">
      <label className="block text-xs text-[var(--text-secondary)]">
        Watched repositories (one owner/repo per line, max 6)
      </label>
      <textarea
        rows={5}
        value={value}
        onChange={(e) =>
          onChange({
            repos: e.target.value
              .split('\n')
              .map((s) => s.trim())
              .filter(Boolean)
              .slice(0, 6),
          })
        }
        className="w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] p-2 font-mono text-xs text-[var(--text-primary)]"
      />
    </div>
  );
};
