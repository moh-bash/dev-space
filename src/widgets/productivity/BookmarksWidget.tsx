import React, { useEffect, useState } from 'react';
import { ExternalLink, Plus, Trash2 } from 'lucide-react';
import { bookmarkRepo } from '@/src/database/repositories';
import { sanitizeExternalUrl } from '@/src/lib/security';
import { EmptyState } from '@/src/components/ui/Primitives';
import type { BookmarkItem, WidgetProps } from '@/src/types';

export const BookmarksWidget: React.FC<WidgetProps> = () => {
  const [items, setItems] = useState<BookmarkItem[]>([]);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');

  const load = async () => {
    setItems(await bookmarkRepo.list());
  };

  useEffect(() => {
    void load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) return;
    await bookmarkRepo.create({ title, url: sanitizeExternalUrl(url) });
    setTitle('');
    setUrl('');
    setAdding(false);
    await load();
  };

  const handleDelete = async (id: string) => {
    await bookmarkRepo.remove(id);
    await load();
  };

  return (
    <div className="flex h-full flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs text-[var(--text-muted)] tabular-nums">
          {items.length} saved
        </span>
        <button
          type="button"
          onClick={() => setAdding(!adding)}
          className="flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          {adding ? 'Close' : 'Add Bookmark'}
        </button>
      </div>

      {adding && (
        <form onSubmit={handleAdd} className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            className="h-8 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs text-[var(--text-primary)]"
          />
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://..."
            className="h-8 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs text-[var(--text-primary)]"
          />
          <button
            type="submit"
            className="h-8 rounded-[var(--radius-control)] bg-[var(--accent-primary)] px-3 text-xs font-medium text-white hover:bg-[var(--accent-hover)] cursor-pointer"
          >
            Save
          </button>
        </form>
      )}

      {items.length === 0 ? (
        <EmptyState title="No bookmarks yet" description="Save reference URLs for quick access." />
      ) : (
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 overflow-y-auto">
          {items.slice(0, 8).map((item) => {
            const safeUrl = sanitizeExternalUrl(item.url);
            let hostname = '';
            try {
              hostname = new URL(safeUrl).hostname.replace(/^www\./, '');
            } catch {
              hostname = item.url;
            }
            return (
              <div
                key={item.id}
                className="group/bm flex items-center justify-between gap-2 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 px-2.5 py-2 hover:border-[var(--border-default)]"
              >
                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-w-0 flex-1"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-medium text-[var(--text-primary)] group-hover/bm:text-[var(--accent-primary)]">
                      {item.title}
                    </span>
                    <ExternalLink className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                  </div>
                  <p className="truncate text-[11px] text-[var(--text-muted)]">{hostname}</p>
                </a>
                <button
                  type="button"
                  onClick={() => void handleDelete(item.id)}
                  aria-label={`Remove ${item.title}`}
                  className="opacity-0 group-hover/bm:opacity-100 text-[var(--text-muted)] hover:text-[var(--status-error)] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
