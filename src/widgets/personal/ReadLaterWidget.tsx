import React, { useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  Check,
  CheckCircle2,
  Circle,
  ExternalLink,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { readLaterRepo } from '@/src/database/repositories';
import { isSafeHttpUrl, sanitizeExternalUrl } from '@/src/lib/security';
import { useAppStore } from '@/src/stores/appStore';
import { Button, Input } from '@/src/components/ui/Primitives';
import type { ReadLaterCategory, ReadLaterItem, WidgetProps } from '@/src/types';

const CATEGORIES: Array<{ id: ReadLaterCategory; en: string; ar: string }> = [
  { id: 'Article', en: 'Article', ar: 'مقال' },
  { id: 'Docs', en: 'Docs', ar: 'توثيق' },
  { id: 'Video', en: 'Video', ar: 'فيديو' },
  { id: 'Tool', en: 'Tool', ar: 'أداة' },
  { id: 'Research', en: 'Research', ar: 'بحث' },
];

type StatusFilter = 'all' | 'unread' | 'read';

function extractHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export const ReadLaterWidget: React.FC<WidgetProps> = () => {
  const { preferences, addToast } = useAppStore();
  const isAr = (preferences.language ?? 'en') === 'ar';

  const [items, setItems] = useState<ReadLaterItem[]>([]);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('unread');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ReadLaterCategory>('all');
  const [showAddForm, setShowAddForm] = useState(false);

  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState<ReadLaterCategory>('Article');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const loadItems = async () => {
    const list = await readLaterRepo.list();
    setItems(list);
  };

  useEffect(() => {
    void loadItems();
  }, []);

  const unreadCount = useMemo(() => items.filter((item) => !item.read).length, [items]);
  const readCount = useMemo(() => items.filter((item) => item.read).length, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter === 'unread' && item.read) return false;
      if (statusFilter === 'read' && !item.read) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.url.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [items, query, statusFilter, categoryFilter]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
      setFormError(isAr ? 'يرجى إدخال رابط المقال أو الصفحة.' : 'Please enter a valid URL.');
      return;
    }
    const normalizedUrl = /^https?:\/\//i.test(trimmedUrl) ? trimmedUrl : `https://${trimmedUrl}`;
    if (!isSafeHttpUrl(normalizedUrl)) {
      setFormError(
        isAr ? 'الرابط يجب أن يبدأ بـ http:// أو https://' : 'URL must start with http:// or https://',
      );
      return;
    }

    try {
      await readLaterRepo.create({
        title,
        url: normalizedUrl,
        category,
        note,
      });
      setTitle('');
      setUrl('');
      setNote('');
      setCategory('Article');
      setShowAddForm(false);
      await loadItems();
      addToast({
        title: isAr ? 'تمت الإضافة إلى قائمة القراءة' : 'Saved to Read Later',
        variant: 'success',
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save link.');
    }
  };

  const handleToggleRead = async (id: string) => {
    await readLaterRepo.toggleRead(id);
    await loadItems();
  };

  const handleRemove = async (id: string) => {
    await readLaterRepo.remove(id);
    await loadItems();
  };

  const getCategoryLabel = (cat: ReadLaterCategory) => {
    const found = CATEGORIES.find((c) => c.id === cat);
    return found ? (isAr ? found.ar : found.en) : cat;
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-2.5">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]">
            <BookMarked className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
              {isAr ? 'قائمة القراءة السريعة' : 'Read Later'}
            </p>
            <p className="text-[10px] text-[var(--text-muted)] tabular-nums">
              {isAr
                ? `${unreadCount} غير مقروء · ${readCount} مقروء`
                : `${unreadCount} unread · ${readCount} read`}
            </p>
          </div>
        </div>
        <Button
          size="sm"
          variant={showAddForm ? 'ghost' : 'primary'}
          onClick={() => {
            setShowAddForm((prev) => !prev);
            setFormError(null);
          }}
          className="h-7 shrink-0 px-2.5 text-[11px]"
        >
          {showAddForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          {showAddForm ? (isAr ? 'إلغاء' : 'Cancel') : isAr ? 'حفظ رابط' : 'Save Link'}
        </Button>
      </div>

      {/* Add Link Form */}
      {showAddForm && (
        <form
          onSubmit={(e) => void handleAdd(e)}
          className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/85 p-2.5 space-y-2"
        >
          <Input
            dir="ltr"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://..."
            className="h-8 text-xs"
            autoFocus
          />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isAr ? 'عنوان اختياري' : 'Optional title'}
              className="h-8 text-xs sm:col-span-2"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ReadLaterCategory)}
              className="h-8 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-card)] px-2 text-xs text-[var(--text-primary)]"
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {isAr ? c.ar : c.en}
                </option>
              ))}
            </select>
          </div>
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={isAr ? 'ملاحظة سريعة (اختياري)' : 'Quick note (optional)'}
            className="h-8 text-xs"
          />
          {formError && <p className="text-[11px] text-[var(--status-error)]">{formError}</p>}
          <div className="flex justify-end">
            <Button type="submit" size="sm" variant="primary" className="h-7 text-[11px]">
              <Check className="h-3.5 w-3.5" />
              {isAr ? 'إضافة' : 'Add'}
            </Button>
          </div>
        </form>
      )}

      {/* Search + Filters */}
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="relative flex-1 min-w-[130px]">
          <Search className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isAr ? 'بحث في الروابط...' : 'Search reading list...'}
            className="h-7 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 ps-8 pe-2 text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'all' | ReadLaterCategory)}
          aria-label={isAr ? 'تصفية بالتصنيف' : 'Filter by category'}
          className="h-7 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 px-2 text-[11px] text-[var(--text-primary)]"
        >
          <option value="all">{isAr ? 'كل التصنيفات' : 'All categories'}</option>
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {isAr ? c.ar : c.en}
            </option>
          ))}
        </select>
      </div>

      {/* Status tabs */}
      <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-secondary)]/60 p-0.5 text-[11px]">
        {(
          [
            { id: 'unread', label: isAr ? `غير مقروء (${unreadCount})` : `Unread (${unreadCount})` },
            { id: 'read', label: isAr ? `مقروء (${readCount})` : `Read (${readCount})` },
            { id: 'all', label: isAr ? `الكل (${items.length})` : `All (${items.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`flex-1 rounded-md py-1 font-medium cursor-pointer transition-colors ${
              statusFilter === tab.id
                ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Items List */}
      <div className="min-h-0 flex-1 overflow-y-auto space-y-1.5 pe-0.5">
        {filtered.length === 0 ? (
          <div className="flex h-full min-h-[96px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] p-4 text-center">
            <BookMarked className="mb-1.5 h-5 w-5 text-[var(--text-muted)]" />
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              {items.length === 0
                ? isAr
                  ? 'لا توجد روابط محفوظة بعد'
                  : 'Your reading list is empty'
                : isAr
                  ? 'لا توجد نتائج مطابقة'
                  : 'No matching links'}
            </p>
            <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">
              {isAr
                ? 'احفظ المقالات والتوثيقات للرجوع إليها لاحقاً.'
                : 'Save articles, docs, and videos to read later.'}
            </p>
          </div>
        ) : (
          filtered.map((item) => {
            const safeUrl = sanitizeExternalUrl(item.url);
            return (
              <div
                key={item.id}
                className={`group flex items-start gap-2 rounded-xl border p-2 transition-colors ${
                  item.read
                    ? 'border-[var(--border-subtle)] bg-[var(--bg-secondary)]/35 opacity-75'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 hover:border-[var(--border-default)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => void handleToggleRead(item.id)}
                  aria-label={
                    item.read
                      ? isAr
                        ? 'تحديد كغير مقروء'
                        : 'Mark as unread'
                      : isAr
                        ? 'تحديد كمقروء'
                        : 'Mark as read'
                  }
                  className="mt-0.5 shrink-0 cursor-pointer text-[var(--text-muted)] hover:text-[var(--accent-primary)] transition-colors"
                >
                  {item.read ? (
                    <CheckCircle2 className="h-4 w-4 text-[var(--status-success)]" />
                  ) : (
                    <Circle className="h-4 w-4" />
                  )}
                </button>

                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-start justify-between gap-2">
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`truncate text-xs font-medium hover:text-[var(--accent-primary)] transition-colors ${
                        item.read ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {item.title}
                    </a>
                    <span className="shrink-0 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 py-0.5 text-[9px] font-medium text-[var(--text-secondary)]">
                      {getCategoryLabel(item.category)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-[var(--text-muted)]">
                    <span dir="ltr" className="truncate font-mono">
                      {extractHost(item.url)}
                    </span>
                    {item.note && (
                      <>
                        <span>·</span>
                        <span className="truncate">{item.note}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-0.5 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={isAr ? 'فتح الرابط' : 'Open link'}
                    className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
                  >
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleRemove(item.id)}
                    aria-label={isAr ? 'حذف' : 'Delete'}
                    className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--status-error)]/15 hover:text-[var(--status-error)] cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
