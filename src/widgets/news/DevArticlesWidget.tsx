import React, { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { fetchDevArticles, type DevArticle } from '@/src/integrations/devto';
import { sanitizeExternalUrl } from '@/src/lib/security';
import { ErrorState, SkeletonRows } from '@/src/components/ui/Primitives';
import type { WidgetProps } from '@/src/types';

interface DevArticlesSettings extends Record<string, unknown> {
  tag?: string;
  limit?: number;
}

const TAGS = ['all', 'typescript', 'react', 'webdev', 'python', 'rust', 'devops'];

export const DevArticlesWidget: React.FC<WidgetProps<DevArticlesSettings>> = ({
  settings,
  onUpdateSettings,
  refreshSignal,
}) => {
  const tag = settings.tag ?? 'typescript';
  const limit = Number(settings.limit ?? 6);

  const [articles, setArticles] = useState<DevArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async (force = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchDevArticles({ tag, perPage: limit }, force);
      setArticles(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch DEV articles');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(refreshSignal > 0);
  }, [tag, limit, refreshSignal]);

  return (
    <div className="flex h-full flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <select
          value={tag}
          onChange={(e) => onUpdateSettings({ tag: e.target.value })}
          aria-label="Filter DEV articles by tag"
          className="h-7 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs text-[var(--text-primary)]"
        >
          {TAGS.map((t) => (
            <option key={t} value={t}>
              {t === 'all' ? 'All Tags' : `#${t}`}
            </option>
          ))}
        </select>
      </div>

      {loading && articles.length === 0 ? (
        <SkeletonRows rows={4} />
      ) : error && articles.length === 0 ? (
        <ErrorState message={error} onRetry={() => void load(true)} />
      ) : (
        <div className="divide-y divide-[var(--border-subtle)] overflow-y-auto">
          {articles.map((article) => (
            <a
              key={article.id}
              href={sanitizeExternalUrl(article.url)}
              target="_blank"
              rel="noopener noreferrer"
              className="block py-2.5 first:pt-0 group/dev"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium leading-snug text-[var(--text-primary)] group-hover/dev:text-[var(--accent-primary)]">
                  {article.title}
                </p>
                <ExternalLink className="mt-0.5 h-3 w-3 shrink-0 text-[var(--text-muted)]" />
              </div>
              <div className="mt-1 flex items-center gap-2 text-[11px] text-[var(--text-muted)] tabular-nums">
                <span>{article.user.name}</span>
                <span aria-hidden="true">·</span>
                <span>{article.reading_time_minutes} min read</span>
                <span aria-hidden="true">·</span>
                <span>{article.positive_reactions_count} reactions</span>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
};
