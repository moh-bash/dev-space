import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Check,
  Copy,
  Download,
  ExternalLink,
  RefreshCw,
  Settings2,
} from 'lucide-react';
import {
  AW_CORS_SNIPPET,
  AW_DOWNLOAD_URL,
  AW_GITHUB_URL,
  DEFAULT_AW_URL,
  fetchActivityWatchToday,
  formatDurationShort,
  isSafeActivityWatchUrl,
  normalizeAwUrl,
  type AwCategoryId,
  type AwFetchResult,
} from '@/src/lib/activityWatch';
import { useAppStore } from '@/src/stores/appStore';
import { Button, Input, Modal } from '@/src/components/ui/Primitives';
import type { WidgetProps } from '@/src/types';

type ViewTab = 'apps' | 'sites' | 'categories';

const CATEGORY_META: Record<AwCategoryId, { en: string; ar: string; color: string }> = {
  coding: { en: 'Coding & Dev', ar: 'البرمجة والتطوير', color: '#3B82F6' },
  browsing: { en: 'Browsing', ar: 'التصفح', color: '#06B6D4' },
  communication: { en: 'Communication', ar: 'التواصل', color: '#8B5CF6' },
  media: { en: 'Media', ar: 'الوسائط', color: '#F59E0B' },
  other: { en: 'Other', ar: 'أخرى', color: '#64748B' },
};

export const ActivityWatchWidget: React.FC<WidgetProps> = ({ refreshSignal }) => {
  const preferences = useAppStore((s) => s.preferences);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const addToast = useAppStore((s) => s.addToast);

  const isAr = (preferences.language ?? 'en') === 'ar';
  const serverUrl = normalizeAwUrl(preferences.activityWatchUrl);

  const [result, setResult] = useState<AwFetchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<ViewTab>('apps');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [urlDraft, setUrlDraft] = useState(serverUrl);
  const [copiedCors, setCopiedCors] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const res = await fetchActivityWatchToday(serverUrl);
    setResult(res);
    setLoading(false);
  }, [serverUrl]);

  useEffect(() => {
    void loadData();
    const interval = window.setInterval(() => {
      void loadData();
    }, 60_000);
    return () => window.clearInterval(interval);
  }, [loadData, refreshSignal]);

  const handleCopyCors = () => {
    void navigator.clipboard?.writeText(AW_CORS_SNIPPET);
    setCopiedCors(true);
    window.setTimeout(() => setCopiedCors(false), 1800);
    addToast({
      title: isAr ? 'تم نسخ إعداد CORS' : 'CORS config copied',
      variant: 'success',
    });
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeAwUrl(urlDraft);
    if (!isSafeActivityWatchUrl(normalized)) {
      addToast({
        title: isAr
          ? 'يُسمح فقط بروابط localhost أو 127.0.0.1 أو HTTPS'
          : 'Only localhost, 127.0.0.1, or HTTPS URLs are allowed',
        variant: 'warning',
      });
      return;
    }
    void updatePreferences({ activityWatchUrl: normalized });
    setSettingsOpen(false);
  };

  const dashboardLink = `${serverUrl}/#/home`;

  const renderSetupState = (reason: 'invalid-url' | 'offline' | 'cors' | 'error') => (
    <div className="flex h-full flex-col justify-between gap-3 text-xs">
      <div className="space-y-2">
        <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 p-3">
          <Activity className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
          <div className="min-w-0 space-y-1">
            <p className="font-semibold text-[var(--text-primary)]">
              {reason === 'cors'
                ? isAr
                  ? 'فعّل CORS لربط ActivityWatch بالمتصفح'
                  : 'Enable CORS to connect local ActivityWatch'
                : isAr
                  ? 'ActivityWatch غير متصل حالياً'
                  : 'ActivityWatch is not connected'}
            </p>
            <p className="leading-relaxed text-[11px] text-[var(--text-secondary)]">
              {reason === 'cors'
                ? isAr
                  ? 'متصفحك يمنع قراءة http://localhost:5600 من صفحة HTTPS إلا بعد إضافة النطاق في ملف aw-server.toml وإعادة تشغيل البرنامج.'
                  : 'Browsers block reading http://localhost:5600 from HTTPS pages until cors_origins is added in aw-server.toml and ActivityWatch is restarted.'
                : isAr
                  ? 'تأكد من تشغيل برنامج ActivityWatch على جهازك (ويندوز/ماك/لينكس) على المنفذ 5600، ثم اضغط إعادة المحاولة.'
                  : 'Make sure ActivityWatch is running locally on port 5600, then retry. You can download it free below.'}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/60 p-2.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] text-[var(--text-muted)]">aw-server.toml</span>
            <button
              type="button"
              onClick={handleCopyCors}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/12 cursor-pointer"
            >
              {copiedCors ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copiedCors ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ' : 'Copy'}
            </button>
          </div>
          <pre
            dir="ltr"
            className="overflow-x-auto rounded bg-[var(--bg-secondary)] p-2 font-mono text-[10px] leading-relaxed text-[var(--text-secondary)]"
          >
            {AW_CORS_SNIPPET}
          </pre>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <Button size="sm" variant="primary" onClick={() => void loadData()} disabled={loading}>
          <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
          {isAr ? 'إعادة المحاولة' : 'Retry'}
        </Button>
        <a
          href={AW_DOWNLOAD_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-8 items-center gap-1 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]/45"
        >
          <Download className="h-3 w-3" />
          {isAr ? 'تنزيل ActivityWatch' : 'Download'}
        </a>
        <a
          href={AW_GITHUB_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-8 items-center gap-1 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ExternalLink className="h-3 w-3" />
          GitHub
        </a>
        <button
          type="button"
          onClick={() => {
            setUrlDraft(serverUrl);
            setSettingsOpen(true);
          }}
          className="ms-auto flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          aria-label={isAr ? 'إعدادات ActivityWatch' : 'ActivityWatch settings'}
        >
          <Settings2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );

  const summary = result?.ok ? result.data : null;
  const maxHour = summary ? Math.max(60, ...summary.hourlySeconds) : 60;
  const focusRatio =
    summary && summary.totalSeconds > 0
      ? Math.round((summary.codingSeconds / summary.totalSeconds) * 100)
      : 0;

  return (
    <div className="flex h-full flex-col gap-3">
      {!summary ? (
        result && !result.ok ? (
          renderSetupState(result.reason)
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-[var(--text-muted)]">
            <RefreshCw className="me-2 h-3.5 w-3.5 animate-spin" />
            {isAr ? 'جارٍ الاتصال بـ ActivityWatch...' : 'Connecting to ActivityWatch...'}
          </div>
        )
      ) : (
        <>
          {/* Header status & KPI row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
              <span className="h-2 w-2 rounded-full bg-[var(--status-success)]" />
              <span>{isAr ? 'متصل محلياً' : 'Connected'}</span>
            </div>
            <div className="flex items-center gap-1">
              <a
                href={dashboardLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-6 items-center gap-1 rounded px-1.5 text-[10px] font-medium text-[var(--text-muted)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]"
                title={dashboardLink}
              >
                <ExternalLink className="h-3 w-3" />
                {isAr ? 'اللوحة' : 'Open'}
              </a>
              <button
                type="button"
                onClick={() => void loadData()}
                className="flex h-6 w-6 items-center justify-center rounded text-[var(--text-muted)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                aria-label={isAr ? 'تحديث' : 'Refresh'}
              >
                <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setUrlDraft(serverUrl);
                  setSettingsOpen(true);
                }}
                className="flex h-6 w-6 items-center justify-center rounded text-[var(--text-muted)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                aria-label={isAr ? 'إعدادات ActivityWatch' : 'ActivityWatch settings'}
              >
                <Settings2 className="h-3 w-3" />
              </button>
            </div>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/65 px-3 py-2">
              <p className="text-[10px] text-[var(--text-muted)]">
                {isAr ? 'نشاط اليوم' : 'Active Today'}
              </p>
              <p className="font-mono text-lg font-bold text-[var(--text-primary)] tabular-nums">
                {formatDurationShort(summary.totalSeconds, isAr)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/65 px-3 py-2">
              <p className="text-[10px] text-[var(--text-muted)]">
                {isAr ? 'البرمجة والتركيز' : 'Coding Focus'}
              </p>
              <p className="font-mono text-lg font-bold text-[var(--accent-primary)] tabular-nums">
                {focusRatio}%
              </p>
            </div>
          </div>

          {/* 24h mini bar chart */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/45 p-2">
            <div className="flex h-12 items-end gap-[2px]" dir="ltr">
              {summary.hourlySeconds.map((secs, hour) => {
                const heightPct = secs > 0 ? Math.max(10, Math.round((secs / maxHour) * 100)) : 4;
                return (
                  <div
                    key={hour}
                    title={`${String(hour).padStart(2, '0')}:00 · ${formatDurationShort(secs, isAr)}`}
                    className={`flex-1 rounded-t-sm transition-all ${
                      secs > 0 ? 'bg-[var(--accent-primary)]/80' : 'bg-[var(--border-default)]/30'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                );
              })}
            </div>
            <div className="mt-1 flex justify-between font-mono text-[9px] text-[var(--text-muted)]" dir="ltr">
              <span>00</span>
              <span>06</span>
              <span>12</span>
              <span>18</span>
              <span>23</span>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-secondary)]/70 p-0.5 text-[11px]">
            {(
              [
                { id: 'apps', label: isAr ? 'التطبيقات' : 'Apps' },
                { id: 'sites', label: isAr ? 'المواقع' : 'Sites' },
                { id: 'categories', label: isAr ? 'التصنيفات' : 'Categories' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex-1 rounded-md px-2 py-1 font-medium cursor-pointer transition-colors ${
                  tab === item.id
                    ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="min-h-0 flex-1 overflow-y-auto space-y-2 pe-0.5 text-xs">
            {tab === 'apps' &&
              (summary.topApps.length === 0 ? (
                <p className="py-4 text-center text-[11px] text-[var(--text-muted)]">
                  {isAr ? 'لا توجد بيانات تطبيقات لليوم بعد.' : 'No app activity logged today yet.'}
                </p>
              ) : (
                summary.topApps.map((item) => {
                  const pct =
                    summary.totalSeconds > 0
                      ? Math.max(4, Math.round((item.seconds / summary.totalSeconds) * 100))
                      : 0;
                  return (
                    <div key={item.app} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-medium text-[var(--text-primary)]">
                          {item.app}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                          {formatDurationShort(item.seconds, isAr)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-secondary)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent-primary)]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              ))}

            {tab === 'sites' &&
              (summary.topDomains.length === 0 ? (
                <p className="py-4 text-center text-[11px] text-[var(--text-muted)]">
                  {isAr
                    ? 'فعّل إضافة aw-watcher-web لعرض إحصائيات المواقع.'
                    : 'Install aw-watcher-web extension to see visited sites.'}
                </p>
              ) : (
                summary.topDomains.map((item) => {
                  const maxSite = summary.topDomains[0]?.seconds || 1;
                  const pct = Math.max(4, Math.round((item.seconds / maxSite) * 100));
                  return (
                    <div key={item.domain} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-medium text-[var(--text-primary)]" dir="ltr">
                          {item.domain}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                          {formatDurationShort(item.seconds, isAr)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-secondary)]">
                        <div
                          className="h-full rounded-full bg-cyan-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              ))}

            {tab === 'categories' &&
              (summary.categories.length === 0 ? (
                <p className="py-4 text-center text-[11px] text-[var(--text-muted)]">
                  {isAr ? 'لا توجد تصنيفات لليوم بعد.' : 'No categorized activity yet.'}
                </p>
              ) : (
                summary.categories.map((cat) => {
                  const meta = CATEGORY_META[cat.id];
                  return (
                    <div key={cat.id} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: meta.color }}
                          />
                          {isAr ? meta.ar : meta.en}
                        </span>
                        <span className="font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                          {formatDurationShort(cat.seconds, isAr)} · {cat.pct}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-secondary)]">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${Math.max(4, cat.pct)}%`, backgroundColor: meta.color }}
                        />
                      </div>
                    </div>
                  );
                })
              ))}
          </div>
        </>
      )}

      {/* Settings Modal */}
      <Modal
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        title={isAr ? 'إعدادات ActivityWatch' : 'ActivityWatch Settings'}
        description={
          isAr
            ? 'اربط صفحة البداية بخادم ActivityWatch المحلي على جهازك.'
            : 'Connect DevSpace directly to your local ActivityWatch server.'
        }
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveSettings} className="space-y-4 text-xs">
          <label className="block space-y-1">
            <span className="font-medium text-[var(--text-secondary)]">
              {isAr ? 'عنوان الخادم المحلي' : 'Local Server URL'}
            </span>
            <Input
              dir="ltr"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              placeholder={DEFAULT_AW_URL}
            />
          </label>

          <label className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 p-3 cursor-pointer">
            <span className="text-[var(--text-primary)]">
              {isAr
                ? 'مزامنة جلسات بومودورو المكتملة تلقائياً'
                : 'Auto-sync completed Pomodoro sessions'}
            </span>
            <input
              type="checkbox"
              checked={preferences.activityWatchSyncPomodoro ?? true}
              onChange={(e) =>
                void updatePreferences({ activityWatchSyncPomodoro: e.target.checked })
              }
              className="accent-[var(--accent-primary)]"
            />
          </label>

          <div className="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/45 p-3">
            <div className="flex items-center justify-between">
              <span className="font-medium text-[var(--text-primary)]">
                {isAr ? 'إعداد CORS لملف aw-server.toml' : 'CORS snippet (aw-server.toml)'}
              </span>
              <button
                type="button"
                onClick={handleCopyCors}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-primary)] cursor-pointer"
              >
                {copiedCors ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copiedCors ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ' : 'Copy'}
              </button>
            </div>
            <pre dir="ltr" className="overflow-x-auto rounded bg-[var(--bg-card)] p-2 font-mono text-[10px] text-[var(--text-secondary)]">
              {AW_CORS_SNIPPET}
            </pre>
            <p className="text-[10px] text-[var(--text-muted)]" dir="ltr">
              Windows: %LOCALAPPDATA%\activitywatch\activitywatch\aw-server\aw-server.toml
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2">
              <a
                href={AW_DOWNLOAD_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline"
              >
                activitywatch.net
              </a>
              <span className="text-[var(--text-muted)]">·</span>
              <a
                href={AW_GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] text-[var(--text-secondary)] hover:underline"
              >
                GitHub
              </a>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" size="sm" variant="ghost" onClick={() => setSettingsOpen(false)}>
                {isAr ? 'إلغاء' : 'Cancel'}
              </Button>
              <Button type="submit" size="sm" variant="primary">
                {isAr ? 'حفظ' : 'Save'}
              </Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
