import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AppWindow,
  Clock,
  Code2,
  Database,
  Download,
  ExternalLink,
  Globe,
  RefreshCw,
  Search,
  Settings2,
  Timer,
} from 'lucide-react';
import {
  AW_DOWNLOAD_URL,
  AW_GITHUB_URL,
  AW_POMODORO_BUCKET,
  DEFAULT_AW_URL,
  fetchActivityWatchReport,
  formatDurationShort,
  isSafeActivityWatchUrl,
  normalizeAwUrl,
  type AwCategoryId,
  type AwDateRange,
  type AwReportResult,
} from '@/src/lib/activityWatch';
import { AwQuickConnectGuide } from '@/src/components/activity-watch/AwQuickConnectGuide';
import { useAppStore } from '@/src/stores/appStore';
import { Button, Input, Modal } from '@/src/components/ui/Primitives';

type SubTab = 'overview' | 'apps' | 'sites' | 'timeline' | 'buckets';

const CATEGORY_META: Record<AwCategoryId, { en: string; ar: string; color: string }> = {
  coding: { en: 'Coding & Dev', ar: 'البرمجة والتطوير', color: '#3B82F6' },
  browsing: { en: 'Browsing', ar: 'التصفح', color: '#06B6D4' },
  communication: { en: 'Communication', ar: 'التواصل', color: '#8B5CF6' },
  media: { en: 'Media', ar: 'الوسائط', color: '#F59E0B' },
  other: { en: 'Other', ar: 'أخرى', color: '#64748B' },
};

export const ActivityWatchView: React.FC = () => {
  const preferences = useAppStore((s) => s.preferences);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const addToast = useAppStore((s) => s.addToast);

  const isAr = (preferences.language ?? 'en') === 'ar';
  const serverUrl = normalizeAwUrl(preferences.activityWatchUrl);

  const [range, setRange] = useState<AwDateRange>('today');
  const [subTab, setSubTab] = useState<SubTab>('overview');
  const [result, setResult] = useState<AwReportResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [urlDraft, setUrlDraft] = useState(serverUrl);

  const loadReport = useCallback(async () => {
    setLoading(true);
    const res = await fetchActivityWatchReport(serverUrl, range);
    setResult(res);
    setLoading(false);
  }, [serverUrl, range]);

  useEffect(() => {
    void loadReport();
    if (range !== 'today') return;
    const id = window.setInterval(() => void loadReport(), 60_000);
    return () => window.clearInterval(id);
  }, [loadReport, range]);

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
    void updatePreferences({ activityWatchUrl: normalized, activityWatchEnabled: true });
    setSettingsOpen(false);
  };

  const report = result?.ok ? result.data : null;
  const q = search.trim().toLowerCase();

  const filteredApps = useMemo(() => {
    if (!report) return [];
    if (!q) return report.topApps;
    return report.topApps.filter(
      (a) => a.app.toLowerCase().includes(q) || a.sampleTitle.toLowerCase().includes(q),
    );
  }, [report, q]);

  const filteredTitles = useMemo(() => {
    if (!report) return [];
    if (!q) return report.topTitles;
    return report.topTitles.filter(
      (t) => t.title.toLowerCase().includes(q) || t.app.toLowerCase().includes(q),
    );
  }, [report, q]);

  const filteredDomains = useMemo(() => {
    if (!report) return [];
    if (!q) return report.topDomains;
    return report.topDomains.filter((d) => d.domain.toLowerCase().includes(q));
  }, [report, q]);

  const focusRatio =
    report && report.totalSeconds > 0
      ? Math.round((report.codingSeconds / report.totalSeconds) * 100)
      : 0;

  const rangeOptions: Array<{ id: AwDateRange; en: string; ar: string }> = [
    { id: 'today', en: 'Today', ar: 'اليوم' },
    { id: 'yesterday', en: 'Yesterday', ar: 'أمس' },
    { id: '7d', en: '7 Days', ar: '7 أيام' },
    { id: '30d', en: '30 Days', ar: '30 يوماً' },
  ];

  const subTabs: Array<{ id: SubTab; en: string; ar: string; Icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', en: 'Overview', ar: 'نظرة عامة', Icon: Activity },
    { id: 'apps', en: 'Apps & Windows', ar: 'التطبيقات والنوافذ', Icon: AppWindow },
    { id: 'sites', en: 'Websites', ar: 'المواقع', Icon: Globe },
    { id: 'timeline', en: 'Timeline', ar: 'الخط الزمني', Icon: Clock },
    { id: 'buckets', en: 'Watchers', ar: 'المصادر', Icon: Database },
  ];

  const maxHour = report ? Math.max(60, ...report.hourlySeconds) : 60;
  const maxDay = report ? Math.max(60, ...report.dailyStats.map((d) => d.seconds)) : 60;

  const formatTimeLabel = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString(isAr ? 'ar' : undefined, {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
                ActivityWatch
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      report ? 'bg-[var(--status-success)]' : 'bg-[var(--status-warning)]'
                    }`}
                  />
                  {report
                    ? isAr
                      ? `متصل محلياً${report.serverInfo?.version ? ` · v${report.serverInfo.version}` : ''}`
                      : `Connected locally${report.serverInfo?.version ? ` · v${report.serverInfo.version}` : ''}`
                    : isAr
                      ? 'غير متصل حالياً'
                      : 'Disconnected'}
                </span>
                {report?.serverInfo?.hostname && (
                  <span className="font-mono text-[11px] text-[var(--text-muted)]" dir="ltr">
                    {report.serverInfo.hostname}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Date Range Switcher */}
          <div className="ds-glass flex items-center gap-0.5 rounded-xl p-1 text-xs">
            {rangeOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`rounded-lg px-2.5 py-1.5 font-medium cursor-pointer transition-colors ${
                  range === opt.id
                    ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isAr ? opt.ar : opt.en}
              </button>
            ))}
          </div>

          <Button size="sm" variant="secondary" onClick={() => void loadReport()} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {isAr ? 'تحديث' : 'Refresh'}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setUrlDraft(serverUrl);
              setSettingsOpen(true);
            }}
          >
            <Settings2 className="h-3.5 w-3.5" />
            {isAr ? 'إعدادات الربط' : 'Connect'}
          </Button>
          <a
            href={`${serverUrl}/#/home`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-surface)]/80 px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            title={`${serverUrl}/#/home`}
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{isAr ? 'الواجهة الأصلية' : 'Classic UI'}</span>
          </a>
        </div>
      </div>

      {/* Offline / CORS Setup State (No fake data!) */}
      {!report && result && !result.ok && (
        <div className="ds-glass rounded-[var(--radius-card)] p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3 max-w-2xl">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]">
                <Activity className="h-5 w-5" />
              </div>
              <div className="space-y-1.5">
                <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                  {result.reason === 'cors'
                    ? isAr
                      ? 'فعّل CORS لربط ActivityWatch بهذه اللوحة'
                      : 'Enable CORS to connect your local ActivityWatch'
                    : isAr
                      ? 'ActivityWatch غير مشغّل أو تعذر الوصول إليه'
                      : 'Unable to reach your local ActivityWatch server'}
                </h2>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {result.reason === 'cors'
                    ? isAr
                      ? 'هذه اللوحة البديلة تتصل مباشرة بـ http://localhost:5600 على جهازك دون أي خادم وسيط. لأن المتصفح يفتح الصفحة عبر HTTPS، أضف السطر أدناه إلى ملف aw-server.toml ثم أعد تشغيل ActivityWatch.'
                      : 'This dashboard connects directly to http://localhost:5600 on your device with zero proxy servers. Because the page is loaded over HTTPS, add the snippet below to aw-server.toml and restart ActivityWatch.'
                    : isAr
                      ? 'شغّل برنامج ActivityWatch على جهازك (ويندوز/ماك/لينكس) وتأكد أنه يستمع على المنفذ 5600، أو نزّله مجاناً من الروابط أدناه.'
                      : 'Start ActivityWatch locally on port 5600 and retry, or download it free using the links below.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={AW_DOWNLOAD_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-white hover:opacity-95"
              >
                <Download className="h-3.5 w-3.5" />
                {isAr ? 'تنزيل ActivityWatch' : 'Download ActivityWatch'}
              </a>
              <a
                href={AW_GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 text-xs font-medium text-[var(--text-primary)]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                GitHub
              </a>
            </div>
          </div>

          <AwQuickConnectGuide />
        </div>
      )}

      {/* Loading State */}
      {!report && !result && (
        <div className="ds-glass flex h-64 items-center justify-center rounded-[var(--radius-card)] text-sm text-[var(--text-secondary)]">
          <RefreshCw className="me-2 h-4 w-4 animate-spin text-[var(--accent-primary)]" />
          {isAr ? 'جارٍ تحميل إحصائيات ActivityWatch...' : 'Loading ActivityWatch statistics...'}
        </div>
      )}

      {/* Connected Dashboard */}
      {report && (
        <>
          {/* KPI Grid */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="ds-glass rounded-[var(--radius-card)] p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>{isAr ? 'إجمالي النشاط' : 'Total Active Time'}</span>
                <Clock className="h-4 w-4 text-[var(--accent-primary)]" />
              </div>
              <p className="font-mono text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                {formatDurationShort(report.totalSeconds, isAr)}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                {report.notAfkSeconds > 0
                  ? isAr
                    ? `نشط فعلي (غير خامل): ${formatDurationShort(report.notAfkSeconds, true)}`
                    : `Non-AFK: ${formatDurationShort(report.notAfkSeconds, false)}`
                  : isAr
                    ? 'مسجّل من مراقب النوافذ'
                    : 'Tracked from window watcher'}
              </p>
            </div>

            <div className="ds-glass rounded-[var(--radius-card)] p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>{isAr ? 'البرمجة والتركيز' : 'Coding & Focus'}</span>
                <Code2 className="h-4 w-4 text-[var(--accent-primary)]" />
              </div>
              <p className="font-mono text-2xl font-bold text-[var(--accent-primary)] tabular-nums">
                {formatDurationShort(report.codingSeconds, isAr)}
              </p>
              <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                {isAr ? `${focusRatio}% من إجمالي الوقت` : `${focusRatio}% of active time`}
              </p>
            </div>

            <div className="ds-glass rounded-[var(--radius-card)] p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>{isAr ? 'ساعة الذروة / الخمول' : 'Peak Hour / AFK'}</span>
                <Activity className="h-4 w-4 text-cyan-400" />
              </div>
              <p className="font-mono text-2xl font-bold text-[var(--text-primary)] tabular-nums" dir="ltr">
                {report.peakHour !== null ? `${String(report.peakHour).padStart(2, '0')}:00` : '—'}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                {report.afkSeconds > 0
                  ? isAr
                    ? `وقت الخمول: ${formatDurationShort(report.afkSeconds, true)}`
                    : `AFK time: ${formatDurationShort(report.afkSeconds, false)}`
                  : isAr
                    ? `${report.topApps.length} تطبيقات مستخدمة`
                    : `${report.topApps.length} active apps`}
              </p>
            </div>

            <div className="ds-glass rounded-[var(--radius-card)] p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>{isAr ? 'جلسات بومودورو' : 'Pomodoro Sessions'}</span>
                <Timer className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="font-mono text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                {report.pomodoroSessions}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                {report.pomodoroSeconds > 0
                  ? formatDurationShort(report.pomodoroSeconds, isAr)
                  : isAr
                    ? 'متزامنة تلقائياً عند إكمال الجلسة'
                    : 'Auto-synced when focus ends'}
              </p>
            </div>
          </div>

          {/* Sub-navigation Tabs + Search */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="ds-glass flex flex-wrap items-center gap-1 rounded-xl p-1">
              {subTabs.map(({ id, en, ar, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSubTab(id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    subTab === id
                      ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{isAr ? ar : en}</span>
                </button>
              ))}
            </div>

            {(subTab === 'apps' || subTab === 'sites') && (
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={isAr ? 'بحث في التطبيقات أو المواقع...' : 'Filter apps or domains...'}
                  className="h-8 ps-8 text-xs"
                />
              </div>
            )}
          </div>

          {/* Overview Tab */}
          {subTab === 'overview' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                {/* Main Bar Chart */}
                <div className="ds-glass lg:col-span-2 rounded-[var(--radius-card)] p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                      {range === 'today' || range === 'yesterday'
                        ? isAr
                          ? 'توزيع النشاط خلال 24 ساعة'
                          : '24-Hour Activity Distribution'
                        : isAr
                          ? 'النشاط اليومي (الأزرق = برمجة)'
                          : 'Daily Activity (Blue = Coding)'}
                    </h2>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {formatDurationShort(report.totalSeconds, isAr)}
                    </span>
                  </div>

                  {range === 'today' || range === 'yesterday' ? (
                    <>
                      <div className="flex h-40 items-end gap-1" dir="ltr">
                        {report.hourlySeconds.map((secs, hour) => {
                          const hPct = secs > 0 ? Math.max(8, Math.round((secs / maxHour) * 100)) : 3;
                          return (
                            <div
                              key={hour}
                              title={`${String(hour).padStart(2, '0')}:00 · ${formatDurationShort(secs, isAr)}`}
                              className={`flex-1 rounded-t-md transition-all ${
                                secs > 0
                                  ? 'bg-[var(--accent-primary)] hover:opacity-90'
                                  : 'bg-[var(--border-default)]/30'
                              }`}
                              style={{ height: `${hPct}%` }}
                            />
                          );
                        })}
                      </div>
                      <div className="flex justify-between font-mono text-[10px] text-[var(--text-muted)]" dir="ltr">
                        <span>00:00</span>
                        <span>06:00</span>
                        <span>12:00</span>
                        <span>18:00</span>
                        <span>23:00</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex h-40 items-end gap-1.5" dir="ltr">
                        {report.dailyStats.map((day) => {
                          const totalPct = day.seconds > 0 ? Math.max(8, Math.round((day.seconds / maxDay) * 100)) : 3;
                          const codeShare = day.seconds > 0 ? Math.round((day.codingSeconds / day.seconds) * 100) : 0;
                          return (
                            <div
                              key={day.dateKey}
                              title={`${day.dateKey} · ${formatDurationShort(day.seconds, isAr)} (${isAr ? 'برمجة' : 'Coding'}: ${formatDurationShort(day.codingSeconds, isAr)})`}
                              className="flex flex-1 flex-col items-center justify-end h-full"
                            >
                              <div
                                className="flex w-full flex-col justify-end overflow-hidden rounded-t-md bg-cyan-500/45"
                                style={{ height: `${totalPct}%` }}
                              >
                                <div
                                  className="w-full bg-[var(--accent-primary)]"
                                  style={{ height: `${codeShare}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="flex justify-between font-mono text-[10px] text-[var(--text-muted)]" dir="ltr">
                        <span>{report.dailyStats[0]?.label}</span>
                        <span>{report.dailyStats[Math.floor(report.dailyStats.length / 2)]?.label}</span>
                        <span>{report.dailyStats[report.dailyStats.length - 1]?.label}</span>
                      </div>
                    </>
                  )}
                </div>

                {/* Categories Card */}
                <div className="ds-glass rounded-[var(--radius-card)] p-5 space-y-4">
                  <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                    {isAr ? 'توزيع التصنيفات' : 'Category Breakdown'}
                  </h2>

                  {report.categories.length === 0 ? (
                    <p className="py-8 text-center text-xs text-[var(--text-muted)]">
                      {isAr ? 'لا توجد بيانات لهذه الفترة.' : 'No categorized activity for this period.'}
                    </p>
                  ) : (
                    <>
                      <div className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--bg-secondary)]" dir="ltr">
                        {report.categories.map((cat) => (
                          <div
                            key={cat.id}
                            title={`${isAr ? CATEGORY_META[cat.id].ar : CATEGORY_META[cat.id].en}: ${cat.pct}%`}
                            style={{
                              width: `${Math.max(2, cat.pct)}%`,
                              backgroundColor: CATEGORY_META[cat.id].color,
                            }}
                          />
                        ))}
                      </div>
                      <div className="space-y-2.5 text-xs">
                        {report.categories.map((cat) => (
                          <div key={cat.id} className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: CATEGORY_META[cat.id].color }}
                              />
                              {isAr ? CATEGORY_META[cat.id].ar : CATEGORY_META[cat.id].en}
                            </span>
                            <span className="font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                              {formatDurationShort(cat.seconds, isAr)} · {cat.pct}%
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Quick Top Apps & Websites */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="ds-glass rounded-[var(--radius-card)] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                      {isAr ? 'أكثر التطبيقات استخداماً' : 'Top Applications'}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setSubTab('apps')}
                      className="text-xs text-[var(--accent-primary)] hover:underline cursor-pointer"
                    >
                      {isAr ? 'عرض الكل' : 'View all'}
                    </button>
                  </div>
                  <div className="space-y-2.5 text-xs">
                    {report.topApps.slice(0, 6).map((item) => (
                      <div key={item.app} className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-medium text-[var(--text-primary)]">{item.app}</span>
                          <span className="shrink-0 font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                            {formatDurationShort(item.seconds, isAr)} · {item.pct ?? 0}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-secondary)]">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.max(4, item.pct ?? 0)}%`,
                              backgroundColor: CATEGORY_META[item.category ?? 'other'].color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                    {report.topApps.length === 0 && (
                      <p className="py-6 text-center text-[var(--text-muted)]">
                        {isAr ? 'لا توجد بيانات تطبيقات بعد.' : 'No app activity recorded yet.'}
                      </p>
                    )}
                  </div>
                </div>

                <div className="ds-glass rounded-[var(--radius-card)] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                      {isAr ? 'أكثر المواقع زيارة' : 'Top Websites'}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setSubTab('sites')}
                      className="text-xs text-[var(--accent-primary)] hover:underline cursor-pointer"
                    >
                      {isAr ? 'عرض الكل' : 'View all'}
                    </button>
                  </div>
                  <div className="space-y-2.5 text-xs">
                    {report.topDomains.slice(0, 6).map((item) => (
                      <div key={item.domain} className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-medium text-[var(--text-primary)]" dir="ltr">
                            {item.domain}
                          </span>
                          <span className="shrink-0 font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                            {formatDurationShort(item.seconds, isAr)} · {item.pct ?? 0}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-secondary)]">
                          <div
                            className="h-full rounded-full bg-cyan-500"
                            style={{ width: `${Math.max(4, item.pct ?? 0)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                    {report.topDomains.length === 0 && (
                      <p className="py-6 text-center text-[var(--text-muted)]">
                        {isAr
                          ? 'ثبّت إضافة aw-watcher-web في كروم لعرض المواقع.'
                          : 'Install aw-watcher-web extension to track visited domains.'}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Apps & Window Titles Tab */}
          {subTab === 'apps' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="ds-glass rounded-[var(--radius-card)] p-5 space-y-3">
                <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  {isAr ? 'التطبيقات' : 'Applications'} ({filteredApps.length})
                </h2>
                <div className="max-h-[520px] space-y-2.5 overflow-y-auto pe-1 text-xs">
                  {filteredApps.map((item) => (
                    <div
                      key={item.app}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 truncate font-semibold text-[var(--text-primary)]">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: CATEGORY_META[item.category ?? 'other'].color }}
                          />
                          <span className="truncate">{item.app}</span>
                        </span>
                        <span className="shrink-0 font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                          {formatDurationShort(item.seconds, isAr)} ({item.pct ?? 0}%)
                        </span>
                      </div>
                      {item.sampleTitle && (
                        <p className="truncate text-[11px] text-[var(--text-muted)]" dir="auto">
                          {item.sampleTitle}
                        </p>
                      )}
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-card)]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.max(3, item.pct ?? 0)}%`,
                            backgroundColor: CATEGORY_META[item.category ?? 'other'].color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="ds-glass rounded-[var(--radius-card)] p-5 space-y-3">
                <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  {isAr ? 'أكثر النوافذ والعناوين نشاطاً' : 'Top Window Titles'} ({filteredTitles.length})
                </h2>
                <div className="max-h-[520px] space-y-2 overflow-y-auto pe-1 text-xs">
                  {filteredTitles.map((item, idx) => (
                    <div
                      key={`${item.app}-${idx}`}
                      className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 p-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="truncate font-medium text-[var(--text-primary)]" dir="auto">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">{item.app}</p>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                        {formatDurationShort(item.seconds, isAr)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Websites Tab */}
          {subTab === 'sites' && (
            <div className="ds-glass rounded-[var(--radius-card)] p-5 space-y-3">
              <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                {isAr ? 'إحصائيات المواقع والروابط' : 'Website Activity'} ({filteredDomains.length})
              </h2>
              {filteredDomains.length === 0 ? (
                <p className="py-10 text-center text-xs text-[var(--text-muted)]">
                  {isAr
                    ? 'لا توجد بيانات مواقع. تأكد من تفعيل إضافة aw-watcher-web في متصفحك.'
                    : 'No domain activity found. Ensure aw-watcher-web is active in your browser.'}
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 text-xs">
                  {filteredDomains.map((d) => (
                    <div
                      key={d.domain}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-semibold text-[var(--text-primary)]" dir="ltr">
                          {d.domain}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                          {formatDurationShort(d.seconds, isAr)} · {d.pct ?? 0}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-card)]">
                        <div
                          className="h-full rounded-full bg-cyan-500"
                          style={{ width: `${Math.max(4, d.pct ?? 0)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Timeline Tab */}
          {subTab === 'timeline' && (
            <div className="ds-glass rounded-[var(--radius-card)] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  {isAr ? 'الخط الزمني للنشاط' : 'Activity Timeline'}
                </h2>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-secondary)]">
                  {(Object.entries(CATEGORY_META) as Array<[AwCategoryId, { en: string; ar: string; color: string }]>).map(
                    ([id, meta]) => (
                      <span key={id} className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: meta.color }} />
                        {isAr ? meta.ar : meta.en}
                      </span>
                    ),
                  )}
                </div>
              </div>

              {/* Compact 24-hour color strip for Today/Yesterday */}
              {(range === 'today' || range === 'yesterday') && (
                <div className="space-y-1">
                  <div className="relative h-8 w-full overflow-hidden rounded-lg bg-[var(--bg-secondary)]" dir="ltr">
                    {report.timeline.map((seg, i) => {
                      const d = new Date(seg.startMs);
                      const minsFromStart = d.getHours() * 60 + d.getMinutes();
                      const leftPct = (minsFromStart / 1440) * 100;
                      const widthPct = Math.max(0.4, (seg.duration / 86400) * 100);
                      return (
                        <div
                          key={`${seg.timestamp}-${i}`}
                          title={`${formatTimeLabel(seg.timestamp)} · ${seg.app} (${formatDurationShort(seg.duration, isAr)})`}
                          className="absolute top-0 bottom-0 opacity-90 hover:opacity-100"
                          style={{
                            left: `${Math.min(99.5, leftPct)}%`,
                            width: `${Math.min(100 - leftPct, widthPct)}%`,
                            backgroundColor: CATEGORY_META[seg.category].color,
                          }}
                        />
                      );
                    })}
                  </div>
                  <div className="flex justify-between font-mono text-[10px] text-[var(--text-muted)]" dir="ltr">
                    <span>00:00</span>
                    <span>06:00</span>
                    <span>12:00</span>
                    <span>18:00</span>
                    <span>24:00</span>
                  </div>
                </div>
              )}

              <div className="max-h-[460px] divide-y divide-[var(--border-subtle)] overflow-y-auto text-xs">
                {report.timeline.map((seg, idx) => (
                  <div key={`${seg.timestamp}-${idx}`} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="w-14 shrink-0 font-mono text-[11px] text-[var(--text-muted)] tabular-nums" dir="ltr">
                        {formatTimeLabel(seg.timestamp)}
                      </span>
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: CATEGORY_META[seg.category].color }}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[var(--text-primary)]">{seg.app}</p>
                        {seg.title && (
                          <p className="truncate text-[11px] text-[var(--text-muted)]" dir="auto">
                            {seg.title}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                      {formatDurationShort(seg.duration, isAr)}
                    </span>
                  </div>
                ))}
                {report.timeline.length === 0 && (
                  <p className="py-10 text-center text-[var(--text-muted)]">
                    {isAr ? 'لا توجد أحداث مسجّلة في هذه الفترة.' : 'No timeline events for this period.'}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Buckets / Watchers Tab */}
          {subTab === 'buckets' && (
            <div className="ds-glass rounded-[var(--radius-card)] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  {isAr ? 'المراقبون والمصادر المتصلة (Buckets)' : 'Connected Watchers (Buckets)'}
                </h2>
                <span className="font-mono text-xs text-[var(--text-muted)]">
                  {report.buckets.length}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
                {report.buckets.map((bucket) => {
                  const isPomodoro = bucket.id === AW_POMODORO_BUCKET;
                  return (
                    <div
                      key={bucket.id}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/55 p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-mono text-[11px] font-semibold text-[var(--text-primary)]" dir="ltr">
                          {bucket.id}
                        </span>
                        {isPomodoro && (
                          <span className="shrink-0 rounded-full bg-[var(--accent-primary)]/15 px-2 py-0.5 text-[10px] font-medium text-[var(--accent-primary)]">
                            DevSpace
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-secondary)]">
                        {bucket.client && <span>client: {bucket.client}</span>}
                        {bucket.type && <span>type: {bucket.type}</span>}
                        {bucket.hostname && <span>host: {bucket.hostname}</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {/* Settings Modal */}
      <Modal
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        title={isAr ? 'إعدادات ActivityWatch' : 'ActivityWatch Settings'}
        description={
          isAr
            ? 'تحكم في عنوان الخادم المحلي ومزامنة جلسات بومودورو.'
            : 'Configure your local ActivityWatch server and Pomodoro sync.'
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
              {isAr ? 'تفعيل التكامل مع بومودورو والويدجت' : 'Enable integration & Pomodoro sync'}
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
          <AwQuickConnectGuide compact />
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => setSettingsOpen(false)}>
              {isAr ? 'إلغاء' : 'Cancel'}
            </Button>
            <Button type="submit" size="sm" variant="primary">
              {isAr ? 'حفظ' : 'Save'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
