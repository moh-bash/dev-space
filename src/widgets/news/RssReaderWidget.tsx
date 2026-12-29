import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  Check,
  ExternalLink,
  Plus,
  RefreshCw,
  Rss,
  Search,
  Settings2,
  Trash2,
} from 'lucide-react';
import { readLaterRepo, rssFeedsRepo } from '@/src/database/repositories';
import {
  createDefaultRssFeeds,
  fetchRssFeed,
  type RssArticle,
} from '@/src/lib/rssReader';
import { isSafeHttpUrl, sanitizeExternalUrl } from '@/src/lib/security';
import { useAppStore } from '@/src/stores/appStore';
import { Button, Input, Modal } from '@/src/components/ui/Primitives';
import type { RssFeedSource, WidgetProps } from '@/src/types';

function formatRelativeDate(ts: number, isAr: boolean): string {
  const diffMin = Math.max(0, Math.round((Date.now() - ts) / 60_000));
  if (diffMin < 60) return isAr ? `منذ ${diffMin} د` : `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return isAr ? `منذ ${diffHr} س` : `${diffHr}h ago`;
  const diffDays = Math.round(diffHr / 24);
  return isAr ? `منذ ${diffDays} ي` : `${diffDays}d ago`;
}

export const RssReaderWidget: React.FC<WidgetProps> = ({ refreshSignal }) => {
  const { preferences, addToast } = useAppStore();
  const isAr = (preferences.language ?? 'en') === 'ar';

  const [feeds, setFeeds] = useState<RssFeedSource[]>([]);
  const [articles, setArticles] = useState<RssArticle[]>([]);
  const [activeFeedId, setActiveFeedId] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [savedUrls, setSavedUrls] = useState<Set<string>>(new Set());

  const [manageOpen, setManageOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newCategory, setNewCategory] = useState('Tech');

  const loadAll = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    try {
      const seededFeeds = await rssFeedsRepo.seedIfEmpty(createDefaultRssFeeds());
      setFeeds(seededFeeds);
      const enabled = seededFeeds.filter((f) => f.enabled);
      const results = await Promise.all(
        enabled.map((source) => fetchRssFeed(source, forceRefresh)),
      );
      const merged = results
        .flat()
        .sort((a, b) => b.publishedAt - a.publishedAt)
        .slice(0, 60);
      setArticles(merged);

      const existingReadLater = await readLaterRepo.list();
      setSavedUrls(new Set(existingReadLater.map((item) => item.url)));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll(false);
  }, [loadAll, refreshSignal]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((a) => {
      if (activeFeedId !== 'all' && a.feedId !== activeFeedId) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.feedName.toLowerCase().includes(q)
      );
    });
  }, [articles, activeFeedId, query]);

  const handleSaveToReadLater = async (article: RssArticle) => {
    if (savedUrls.has(article.link)) return;
    await readLaterRepo.create({
      title: article.title,
      url: article.link,
      category: 'Article',
      note: article.feedName,
    });
    setSavedUrls((prev) => new Set(prev).add(article.link));
    addToast({
      title: isAr ? 'تم حفظ المقال في قائمة القراءة' : 'Saved to Read Later',
      description: article.title,
      variant: 'success',
    });
  };

  const handleAddFeed = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = newUrl.trim();
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    if (!isSafeHttpUrl(normalized)) {
      addToast({
        title: isAr ? 'رابط RSS غير صالح' : 'Invalid RSS feed URL',
        variant: 'warning',
      });
      return;
    }
    await rssFeedsRepo.add({
      name: newName.trim() || new URL(normalized).hostname.replace(/^www\./, ''),
      url: normalized,
      category: newCategory.trim() || 'Tech',
    });
    setNewName('');
    setNewUrl('');
    await loadAll(true);
  };

  const handleToggleFeed = async (id: string) => {
    await rssFeedsRepo.toggle(id);
    await loadAll(false);
  };

  const handleRemoveFeed = async (id: string) => {
    await rssFeedsRepo.remove(id);
    if (activeFeedId === id) setActiveFeedId('all');
    await loadAll(false);
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-2.5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-orange-500/15 text-orange-400">
            <Rss className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
              {isAr ? 'موجز الأخبار التقنية (RSS)' : 'Tech News RSS Reader'}
            </p>
            <p className="text-[10px] text-[var(--text-muted)]">
              {isAr
                ? `${feeds.filter((f) => f.enabled).length} مصادر مفعّلة`
                : `${feeds.filter((f) => f.enabled).length} active feeds`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => void loadAll(true)}
            aria-label={isAr ? 'تحديث الأخبار' : 'Refresh feeds'}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setManageOpen(true)}
            aria-label={isAr ? 'إدارة مصادر RSS' : 'Manage RSS feeds'}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Settings2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Search + Feed filter chips */}
      <div className="relative">
        <Search className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={isAr ? 'ابحث في المقالات...' : 'Filter articles...'}
          className="h-7 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 ps-8 pe-2 text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
        />
      </div>

      <div className="flex items-center gap-1 overflow-x-auto pb-0.5 text-[10px]">
        <button
          type="button"
          onClick={() => setActiveFeedId('all')}
          className={`shrink-0 rounded-md px-2 py-1 font-medium cursor-pointer transition-colors ${
            activeFeedId === 'all'
              ? 'bg-[var(--accent-primary)] text-white'
              : 'bg-[var(--bg-secondary)]/70 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          {isAr ? 'الكل' : 'All'}
        </button>
        {feeds
          .filter((f) => f.enabled)
          .map((feed) => (
            <button
              key={feed.id}
              type="button"
              onClick={() => setActiveFeedId(feed.id)}
              className={`shrink-0 rounded-md px-2 py-1 font-medium cursor-pointer transition-colors whitespace-nowrap ${
                activeFeedId === feed.id
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'bg-[var(--bg-secondary)]/70 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {feed.name}
            </button>
          ))}
      </div>

      {/* Articles Feed */}
      <div className="min-h-0 flex-1 overflow-y-auto space-y-1.5 pe-0.5">
        {loading && articles.length === 0 ? (
          <div className="space-y-2 py-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-[var(--bg-secondary)]/60" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex h-full min-h-[100px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] p-4 text-center">
            <Rss className="mb-1.5 h-5 w-5 text-[var(--text-muted)]" />
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              {isAr ? 'لا توجد مقالات حالياً' : 'No articles available'}
            </p>
            <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">
              {isAr
                ? 'اضغط تحديث أو أضف رابط RSS مخصص من زر الإعدادات.'
                : 'Refresh or add a custom RSS feed via the settings icon.'}
            </p>
          </div>
        ) : (
          filtered.map((article) => {
            const safeUrl = sanitizeExternalUrl(article.link);
            const isSaved = savedUrls.has(article.link);
            return (
              <article
                key={article.id}
                className="group rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 p-2.5 hover:border-[var(--border-default)] transition-colors space-y-1"
              >
                <div className="flex items-start justify-between gap-2">
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="line-clamp-2 text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors"
                  >
                    {article.title}
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleSaveToReadLater(article)}
                    title={
                      isSaved
                        ? isAr
                          ? 'محفوظ في قائمة القراءة'
                          : 'Saved in Read Later'
                        : isAr
                          ? 'حفظ إلى قائمة القراءة'
                          : 'Save to Read Later'
                    }
                    aria-label={isAr ? 'حفظ إلى قائمة القراءة' : 'Save to Read Later'}
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md cursor-pointer transition-colors ${
                      isSaved
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'text-[var(--text-muted)] hover:bg-[var(--accent-primary)]/15 hover:text-[var(--accent-primary)]'
                    }`}
                  >
                    {isSaved ? <Check className="h-3.5 w-3.5" /> : <BookMarked className="h-3.5 w-3.5" />}
                  </button>
                </div>
                {article.summary && (
                  <p className="line-clamp-1 text-[10px] text-[var(--text-muted)]">
                    {article.summary}
                  </p>
                )}
                <div className="flex items-center justify-between gap-2 text-[10px] text-[var(--text-muted)]">
                  <span className="truncate font-medium text-[var(--text-secondary)]">
                    {article.feedName} · {formatRelativeDate(article.publishedAt, isAr)}
                  </span>
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 hover:text-[var(--text-primary)]"
                  >
                    <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Manage RSS Feeds Modal */}
      <Modal
        open={manageOpen}
        onOpenChange={setManageOpen}
        title={isAr ? 'إدارة مصادر RSS' : 'Manage RSS Feeds'}
        description={
          isAr
            ? 'أضف مدونات ومواقع المطورين المفضلة لديك (RSS أو Atom).'
            : 'Follow your favorite developer blogs via RSS or Atom URLs.'
        }
        maxWidth="max-w-lg"
      >
        <div className="space-y-4 text-xs">
          <form onSubmit={(e) => void handleAddFeed(e)} className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 p-3">
            <Input
              dir="ltr"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="https://example.com/feed.xml"
              className="h-8 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={isAr ? 'اسم المصدر' : 'Feed name'}
                className="h-8 text-xs"
              />
              <Input
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder={isAr ? 'التصنيف (مثال: برمجة)' : 'Category'}
                className="h-8 text-xs"
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" size="sm" variant="primary" className="h-7 text-[11px]">
                <Plus className="h-3.5 w-3.5" />
                {isAr ? 'إضافة المصدر' : 'Add Feed'}
              </Button>
            </div>
          </form>

          <div className="max-h-56 space-y-1.5 overflow-y-auto">
            {feeds.map((feed) => (
              <div
                key={feed.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]/60 px-3 py-2"
              >
                <label className="flex min-w-0 flex-1 items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={feed.enabled}
                    onChange={() => void handleToggleFeed(feed.id)}
                  />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[var(--text-primary)]">{feed.name}</p>
                    <p dir="ltr" className="truncate font-mono text-[10px] text-[var(--text-muted)]">
                      {feed.url}
                    </p>
                  </div>
                </label>
                <button
                  type="button"
                  onClick={() => void handleRemoveFeed(feed.id)}
                  aria-label={isAr ? 'حذف المصدر' : 'Remove feed'}
                  className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--status-error)]/15 hover:text-[var(--status-error)] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  );
};
