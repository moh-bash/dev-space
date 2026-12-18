import React, { useEffect, useState } from 'react';
import { ExternalLink, MessageSquare } from 'lucide-react';
import { fetchHackerNewsStories, type HackerNewsItem } from '@/src/integrations/hacker-news';
import { sanitizeExternalUrl } from '@/src/lib/security';
import { ErrorState, SkeletonRows } from '@/src/components/ui/Primitives';
import type { WidgetProps } from '@/src/types';

interface HackerNewsSettings extends Record<string, unknown> {
  feed?: 'top' | 'new' | 'best';
  limit?: number;
}

export const HackerNewsWidget: React.FC<WidgetProps<HackerNewsSettings>> = ({
  settings,
  onUpdateSettings,
  refreshSignal,
}) => {
  const feed = settings.feed ?? 'top';
  const limit = Number(settings.limit ?? 8);

  const [stories, setStories] = useState<HackerNewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async (force = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchHackerNewsStories(feed, limit, force);
      setStories(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch Hacker News');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(refreshSignal > 0);
  }, [feed, limit, refreshSignal]);

  return (
    <div className="flex h-full flex-col gap-2.5">
      <div className="flex items-center gap-1 rounded-[var(--radius-control)] bg-[var(--bg-secondary)] p-0.5 self-start">
        {(['top', 'best', 'new'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => onUpdateSettings({ feed: tab })}
            className={`rounded px-2.5 py-1 text-xs font-medium capitalize cursor-pointer transition-colors ${
              feed === tab
                ? 'bg-[var(--bg-card)] text-[var(--text-primary)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading && stories.length === 0 ? (
        <SkeletonRows rows={5} />
      ) : error && stories.length === 0 ? (
        <ErrorState message={error} onRetry={() => void load(true)} />
      ) : (
        <div className="divide-y divide-[var(--border-subtle)] overflow-y-auto">
          {stories.map((story) => {
            const targetUrl = sanitizeExternalUrl(
              story.url || `https://news.ycombinator.com/item?id=${story.id}`,
            );
            const discussionUrl = `https://news.ycombinator.com/item?id=${story.id}`;
            return (
              <div key={story.id} className="py-2 first:pt-0">
                <a
                  href={targetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-start gap-1 text-xs font-medium leading-snug text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
                >
                  <span>{story.title}</span>
                  <ExternalLink className="mt-0.5 h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                </a>
                <div className="mt-1 flex items-center gap-2 text-[11px] text-[var(--text-muted)] tabular-nums">
                  <span>{story.score} pts</span>
                  <span aria-hidden="true">·</span>
                  <span>by {story.by}</span>
                  <span aria-hidden="true">·</span>
                  <a
                    href={discussionUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                  >
                    <MessageSquare className="h-3 w-3" />
                    {story.descendants}
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
