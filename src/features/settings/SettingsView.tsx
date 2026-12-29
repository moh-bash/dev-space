import React, { useEffect, useState } from 'react';
import {
  Activity,
  Archive,
  Check,
  Chrome,
  Copy,
  Database,
  Download,
  ExternalLink,
  HardDrive,
  Info,
  Keyboard,
  Languages,
  LayoutGrid,
  Moon,
  MoonStar,
  Palette,
  RefreshCw,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import {
  backupRepo,
  cacheRepo,
  type DevSpaceBackup,
} from '@/src/database/repositories';
import { db } from '@/src/database/db';
import { useAppStore } from '@/src/stores/appStore';
import { getAllSearchEngines, type CustomSearchEngine } from '@/src/lib/searchEngines';
import { CustomEnginesModal } from '@/src/components/search/CustomEnginesModal';
import { WallpaperPicker } from '@/src/components/wallpaper/WallpaperPicker';
import { PrayerDhikrSettings } from './PrayerDhikrSettings';
import {
  APP_VERSION,
  checkForExtensionUpdate,
  DEVSPACE_PUBLIC_URL,
  downloadChromeManifestJson,
  downloadChromeRedirectHtml,
  downloadChromeRedirectManifestJson,
  type UpdateCheckResult,
} from '@/src/lib/chromeExtension';
import {
  AW_CORS_SNIPPET,
  AW_DOWNLOAD_URL,
  AW_GITHUB_URL,
  DEFAULT_AW_URL,
  isSafeActivityWatchUrl,
  normalizeAwUrl,
} from '@/src/lib/activityWatch';
import { UI_STYLE_OPTIONS } from '@/src/lib/uiStyles';
import { t } from '@/src/lib/i18n';
import { Button, ConfirmDialog, Input } from '@/src/components/ui/Primitives';
import { PWAInstallButton } from '@/src/components/ui/PWAInstallButton';
import type { ThemeId, UiFontScale } from '@/src/types';

type SettingsTab =
  | 'start-page'
  | 'prayer'
  | 'chrome'
  | 'appearance'
  | 'general'
  | 'workspace'
  | 'storage'
  | 'backup'
  | 'shortcuts'
  | 'privacy'
  | 'about';

const THEMES: Array<{ id: ThemeId; nameEn: string; nameAr: string; preview: string; accentBar: string }> = [
  { id: 'dark-premium', nameEn: 'Dark Premium', nameAr: 'داكن فاخر', preview: '#080B12', accentBar: '#151F30' },
  { id: 'midnight-blue', nameEn: 'Midnight Blue', nameAr: 'أزرق ليلي', preview: '#060913', accentBar: '#131E36' },
  { id: 'graphite', nameEn: 'Graphite', nameAr: 'جرافيت', preview: '#0C0D10', accentBar: '#1D2028' },
  { id: 'light', nameEn: 'Light', nameAr: 'فاتح', preview: '#F8FAFC', accentBar: '#E2E8F0' },
];

const ACCENTS = [
  { name: 'Blue', value: '#3B82F6' },
  { name: 'Cyan', value: '#06B6D4' },
  { name: 'Violet', value: '#8B5CF6' },
  { name: 'Rose', value: '#F43F5E' },
  { name: 'Emerald', value: '#10B981' },
  { name: 'Amber', value: '#F59E0B' },
  { name: 'Indigo', value: '#6366F1' },
  { name: 'Teal', value: '#14B8A6' },
];

export const SettingsView: React.FC = () => {
  const {
    preferences,
    updatePreferences,
    setLanguage,
    init,
    addToast,
    customSearchEngines,
    settingsTab,
    setCustomizeDrawerOpen,
  } = useAppStore();
  const lang = preferences.language ?? 'en';
  const isAr = lang === 'ar';
  const isLight = preferences.theme === 'light';
  const copy = t(lang);
  const [tab, setTab] = useState<SettingsTab>(() =>
    (['start-page', 'prayer', 'chrome', 'appearance', 'general', 'workspace', 'storage', 'backup', 'shortcuts', 'privacy', 'about'].includes(
      settingsTab,
    )
      ? (settingsTab as SettingsTab)
      : 'start-page'),
  );
  const [manageEnginesOpen, setManageEnginesOpen] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    if (
      settingsTab &&
      ['start-page', 'prayer', 'chrome', 'appearance', 'general', 'workspace', 'storage', 'backup', 'shortcuts', 'privacy', 'about'].includes(
        settingsTab,
      )
    ) {
      setTab(settingsTab as SettingsTab);
    }
  }, [settingsTab]);

  const [counts, setCounts] = useState({
    workspaces: 0,
    widgets: 0,
    bookmarks: 0,
    rssFeeds: 0,
    readLater: 0,
    notes: 0,
    tasks: 0,
    snippets: 0,
    shortcuts: 0,
    searchEngines: 0,
    wallpapers: 0,
    adhanAudio: 0,
    cached: 0,
  });

  const [storageQuota, setStorageQuota] = useState<{
    usageBytes: number | null;
    quotaBytes: number | null;
    persisted: boolean | null;
  }>({ usageBytes: null, quotaBytes: null, persisted: null });

  const [lastBackupAt, setLastBackupAt] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem('devspace.lastBackupAt');
    } catch {
      return null;
    }
  });

  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateResult, setUpdateResult] = useState<UpdateCheckResult | null>(null);

  const [pendingBackup, setPendingBackup] = useState<DevSpaceBackup | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const allSearchEngines = getAllSearchEngines(
    customSearchEngines.map((e): CustomSearchEngine => ({ ...e, isCustom: true })),
  );

  const loadStorageStats = async () => {
    const [
      workspaces,
      widgets,
      bookmarks,
      rssFeeds,
      readLater,
      notes,
      tasks,
      snippets,
      shortcuts,
      searchEngines,
      wallpapers,
      adhanAudio,
      cached,
    ] = await Promise.all([
      db.workspaces.count(),
      db.widgetInstances.count(),
      db.bookmarks.count(),
      db.rssFeeds.count(),
      db.readLater.count(),
      db.notes.count(),
      db.tasks.count(),
      db.snippets.count(),
      db.shortcuts.count(),
      db.searchEngines.count(),
      db.wallpapers.count(),
      db.adhanAudio.count(),
      cacheRepo.count(),
    ]);
    setCounts({
      workspaces,
      widgets,
      bookmarks,
      rssFeeds,
      readLater,
      notes,
      tasks,
      snippets,
      shortcuts,
      searchEngines,
      wallpapers,
      adhanAudio,
      cached,
    });

    if (typeof navigator !== 'undefined' && navigator.storage) {
      try {
        const [estimate, persisted] = await Promise.all([
          navigator.storage.estimate ? navigator.storage.estimate() : Promise.resolve(null),
          navigator.storage.persisted ? navigator.storage.persisted() : Promise.resolve(null),
        ]);
        setStorageQuota({
          usageBytes: typeof estimate?.usage === 'number' ? estimate.usage : null,
          quotaBytes: typeof estimate?.quota === 'number' ? estimate.quota : null,
          persisted: typeof persisted === 'boolean' ? persisted : null,
        });
      } catch {
        // Storage Manager API unavailable in restricted contexts
      }
    }
  };

  useEffect(() => {
    void loadStorageStats();
  }, [tab]);

  const handleRequestPersist = async () => {
    if (typeof navigator === 'undefined' || !navigator.storage?.persist) {
      addToast({
        title: isAr ? 'المتصفح لا يدعم طلب التخزين الدائم' : 'Persistent storage is not supported in this browser',
        variant: 'warning',
      });
      return;
    }
    const granted = await navigator.storage.persist();
    setStorageQuota((prev) => ({ ...prev, persisted: granted }));
    addToast({
      title: granted
        ? isAr
          ? 'تم تفعيل التخزين الدائم لحماية بياناتك'
          : 'Persistent storage enabled'
        : isAr
          ? 'لم يمنح المتصفح صلاحية التخزين الدائم حالياً'
          : 'Browser did not grant persistent storage',
      variant: granted ? 'success' : 'info',
    });
  };

  const handleCheckUpdate = async () => {
    setCheckingUpdate(true);
    const result = await checkForExtensionUpdate();
    setUpdateResult(result);
    setCheckingUpdate(false);
    if (result.status === 'update-available') {
      addToast({
        title: isAr ? `تحديث جديد متاح (v${result.latestVersion})` : `Update available (v${result.latestVersion})`,
        variant: 'info',
      });
    } else if (result.status === 'up-to-date') {
      addToast({
        title: isAr ? `أنت على أحدث إصدار (v${APP_VERSION})` : `You are up to date (v${APP_VERSION})`,
        variant: 'success',
      });
    } else {
      addToast({
        title: isAr ? 'تعذر التحقق من التحديثات حالياً' : 'Unable to check for updates',
        description: result.error,
        variant: 'warning',
      });
    }
  };

  const formatBytes = (bytes: number | null): string => {
    if (bytes === null || !Number.isFinite(bytes)) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const renderUpdateCard = () => (
    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
            {isAr ? 'الإصدار وتحديثات الإضافة' : 'Version & Extension Updates'}
          </h3>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)] tabular-nums">
            {isAr ? `الإصدار الحالي: v${APP_VERSION}` : `Current version: v${APP_VERSION}`}
          </p>
        </div>
        <Button
          size="sm"
          variant="primary"
          disabled={checkingUpdate}
          onClick={() => void handleCheckUpdate()}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${checkingUpdate ? 'animate-spin' : ''}`} />
          {checkingUpdate
            ? isAr
              ? 'جارٍ التحقق...'
              : 'Checking...'
            : isAr
              ? 'التحقق من التحديثات'
              : 'Check for Updates'}
        </Button>
      </div>

      {updateResult && updateResult.status !== 'error' && updateResult.info && (
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]/70 p-3 space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[var(--text-primary)]">
              {updateResult.status === 'update-available'
                ? isAr
                  ? `إصدار جديد متاح: v${updateResult.latestVersion}`
                  : `New version available: v${updateResult.latestVersion}`
                : isAr
                  ? `أنت تستخدم أحدث إصدار (v${updateResult.latestVersion})`
                  : `Up to date (v${updateResult.latestVersion})`}
            </span>
            {updateResult.info.releasedAt && (
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                {updateResult.info.releasedAt}
              </span>
            )}
          </div>
          {(isAr ? updateResult.info.notesAr : updateResult.info.notesEn).length > 0 && (
            <ul className="list-disc ps-4 space-y-1 text-[11px] text-[var(--text-secondary)]">
              {(isAr ? updateResult.info.notesAr : updateResult.info.notesEn).map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            {updateResult.status === 'update-available' && (
              <Button size="sm" variant="primary" onClick={() => window.location.reload()}>
                <RefreshCw className="h-3.5 w-3.5" />
                {isAr ? 'تحديث الصفحة الآن' : 'Reload Now'}
              </Button>
            )}
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                downloadChromeRedirectManifestJson();
                addToast({
                  title: isAr ? 'تم تحميل manifest.json المحدّث' : 'Updated manifest.json downloaded',
                  variant: 'success',
                });
              }}
            >
              <Download className="h-3.5 w-3.5" />
              {isAr ? 'تحميل ملفات التحديث' : 'Download Updated Manifest'}
            </Button>
          </div>
        </div>
      )}

      {updateResult?.status === 'error' && (
        <p className="text-[11px] text-[var(--status-warning)]">{updateResult.error}</p>
      )}
    </div>
  );

  const handleExport = async () => {
    const payload = await backupRepo.exportBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `devspace-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    const iso = new Date().toISOString();
    setLastBackupAt(iso);
    try {
      window.localStorage.setItem('devspace.lastBackupAt', iso);
    } catch {
      // ignore storage quota errors
    }
    addToast({ title: isAr ? 'تم تصدير النسخة الاحتياطية' : 'Backup exported', variant: 'success' });
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const result = backupRepo.validateBackupJson(text);
    if (!result.valid) {
      setImportError(result.error);
      setPendingBackup(null);
      return;
    }
    setPendingBackup(result.backup);
    e.target.value = '';
  };

  const confirmRestore = async () => {
    if (!pendingBackup) return;
    await backupRepo.restoreBackup(pendingBackup);
    setPendingBackup(null);
    await init();
    await loadStorageStats();
    addToast({
      title: isAr ? 'تمت استعادة النسخة الاحتياطية بنجاح' : 'Backup restored successfully',
      variant: 'success',
    });
  };

  const handleClearCache = async () => {
    await cacheRepo.clearAll();
    await loadStorageStats();
    addToast({
      title: isAr ? 'تم مسح ذاكرة التخزين المؤقت' : 'API response cache cleared',
      variant: 'info',
    });
  };

  const handleClearAllData = async () => {
    await backupRepo.clearAllLocalData(true);
    await init();
    await loadStorageStats();
    addToast({
      title: isAr ? 'تمت إعادة ضبط البيانات المحلية' : 'Local data reset to defaults',
      variant: 'info',
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
            {isAr ? 'الإعدادات' : 'Settings'}
          </h1>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            {isAr
              ? 'خصص اللغة، المظهر، الخلفيات، أوقات الصلاة والأذان، والنسخ الاحتياطي.'
              : 'Customize language, theme, wallpapers, prayer times & Adhan, and backups.'}
          </p>
        </div>

        {/* Language & Light/Dark Theme Toggles (moved inside Settings) */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-1">
            <button
              type="button"
              onClick={() => void setLanguage('en')}
              aria-label="Switch to English"
              className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-medium cursor-pointer transition-colors ${
                !isAr
                  ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Languages className="h-3.5 w-3.5" />
              EN
            </button>
            <button
              type="button"
              onClick={() => void setLanguage('ar')}
              aria-label="Switch to Arabic"
              className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-medium cursor-pointer transition-colors ${
                isAr
                  ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              العربية
            </button>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-1">
            <button
              type="button"
              onClick={() => void updatePreferences({ theme: 'dark-premium' })}
              aria-label={copy.switchThemeDark}
              className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-medium cursor-pointer transition-colors ${
                !isLight
                  ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              {copy.darkMode}
            </button>
            <button
              type="button"
              onClick={() => void updatePreferences({ theme: 'light' })}
              aria-label={copy.switchThemeLight}
              className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-medium cursor-pointer transition-colors ${
                isLight
                  ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              {copy.lightMode}
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        <nav className="ds-glass flex flex-row lg:flex-col gap-1 overflow-x-auto lg:overflow-y-auto lg:sticky lg:top-6 lg:self-start lg:max-h-[calc(100vh-7rem)] rounded-[var(--radius-card)] p-2 h-fit">
          {(
            [
              { id: 'start-page', label: isAr ? 'صفحة البداية والخلفيات' : 'Start Page & Wallpapers', Icon: Sparkles },
              { id: 'appearance', label: isAr ? 'المظهر وتصميم العناصر' : 'Appearance & Style', Icon: Palette },
              { id: 'prayer', label: copy.prayerTabLabel, Icon: MoonStar },
              { id: 'chrome', label: copy.chromeTabLabel, Icon: Chrome },
              { id: 'general', label: isAr ? 'عام و GitHub و AW' : 'General & Integrations', Icon: SlidersHorizontal },
              { id: 'workspace', label: isAr ? 'مساحة العمل' : 'Workspace & Widgets', Icon: LayoutGrid },
              { id: 'storage', label: isAr ? 'التخزين المحلي' : 'Data & Storage', Icon: Database },
              { id: 'backup', label: isAr ? 'النسخ الاحتياطي' : 'Backup & Restore', Icon: Archive },
              { id: 'shortcuts', label: isAr ? 'اختصارات المفاتيح' : 'Keyboard Shortcuts', Icon: Keyboard },
              { id: 'privacy', label: isAr ? 'الخصوصية' : 'Privacy', Icon: Shield },
              { id: 'about', label: isAr ? 'حول و PWA' : 'About & PWA', Icon: Info },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex items-center gap-2.5 rounded-[var(--radius-control)] px-3 py-2.5 text-start text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                tab === id
                  ? 'bg-[var(--accent-primary)]/16 text-[var(--accent-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/70 hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="ds-glass lg:col-span-3 rounded-[var(--radius-card)] p-5 sm:p-6 space-y-6">
          {tab === 'prayer' && <PrayerDhikrSettings />}
          {tab === 'chrome' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]">
                    <Chrome className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                      {copy.chromeTitle}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {copy.chromeDesc}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-4 space-y-3">
                <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  {copy.chromeStep1Title}
                </h3>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {copy.chromeStep1Desc}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    readOnly
                    value={DEVSPACE_PUBLIC_URL}
                    dir="ltr"
                    className="h-8 flex-1 min-w-[200px] font-mono text-xs"
                  />
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      void navigator.clipboard?.writeText(DEVSPACE_PUBLIC_URL);
                      setCopiedUrl(true);
                      window.setTimeout(() => setCopiedUrl(false), 1800);
                      addToast({ title: copy.chromeCopied, description: DEVSPACE_PUBLIC_URL, variant: 'success' });
                    }}
                  >
                    {copiedUrl ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedUrl ? copy.chromeCopied : copy.chromeCopyUrl}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      void navigator.clipboard?.writeText('chrome://settings/onStartup');
                      addToast({ title: copy.chromeCopied, description: 'chrome://settings/onStartup', variant: 'info' });
                    }}
                  >
                    {copy.chromeSettingsStartup}
                  </Button>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-4 space-y-3">
                <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  {lang === 'ar'
                    ? 'الخيار 2 — تبويب جديد في كروم بدون متجر كروم (إضافة محلية من ملفين)'
                    : 'Option 2 — Chrome New Tab Without Chrome Web Store (2-File Local Extension)'}
                </h3>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {copy.welcomeRedirectDesc}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      downloadChromeRedirectManifestJson();
                      addToast({
                        title: lang === 'ar' ? 'تم تحميل manifest.json' : 'manifest.json downloaded',
                        variant: 'success',
                      });
                    }}
                  >
                    <Download className="h-3.5 w-3.5" />
                    {copy.chromeDownloadRedirectManifest}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      downloadChromeRedirectHtml(DEVSPACE_PUBLIC_URL);
                      addToast({
                        title: lang === 'ar' ? 'تم تحميل newtab.html' : 'newtab.html downloaded',
                        variant: 'success',
                      });
                    }}
                  >
                    <Download className="h-3.5 w-3.5" />
                    {copy.chromeDownloadRedirectHtml}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      void navigator.clipboard?.writeText('chrome://extensions');
                      addToast({ title: copy.chromeCopied, description: 'chrome://extensions', variant: 'info' });
                    }}
                  >
                    {copy.chromeSettingsExtensions}
                  </Button>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-4 space-y-3">
                <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  {lang === 'ar'
                    ? 'الخيار 3 — نسخة كاملة دون إنترنت (dist/)'
                    : 'Option 3 — Full Self-Hosted Offline Extension (dist/)'}
                </h3>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {copy.chromeStep2Desc}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      downloadChromeManifestJson();
                      addToast({
                        title: lang === 'ar' ? 'تم تحميل manifest.json' : 'manifest.json downloaded',
                        variant: 'success',
                      });
                    }}
                  >
                    <Download className="h-3.5 w-3.5" />
                    {copy.chromeDownloadManifest}
                  </Button>
                  <PWAInstallButton />
                </div>
              </div>

              {renderUpdateCard()}
            </div>
          )}

          {tab === 'start-page' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                    {lang === 'ar' ? 'صفحة البداية والخلفيات' : 'Start Page & Search'}
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {copy.customizeDesc}
                  </p>
                </div>
                <Button size="sm" variant="secondary" onClick={() => setCustomizeDrawerOpen(true)}>
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  {copy.customize}
                </Button>
              </div>

              {/* Wallpaper Manager (Local Upload + Free Gallery + Presets) */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 p-4 space-y-3">
                <h3 className="font-display text-xs font-semibold text-[var(--text-primary)]">
                  {copy.sectionBackground}
                </h3>
                <WallpaperPicker />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="text-xs">
                  <span className="text-[var(--text-secondary)]">{copy.displayNameLabel}</span>
                  <Input
                    value={preferences.displayName ?? ''}
                    onChange={(e) => void updatePreferences({ displayName: e.target.value })}
                    placeholder={copy.displayNamePlaceholder}
                    className="mt-1"
                  />
                </label>

                <label className="text-xs">
                  <span className="text-[var(--text-secondary)]">{copy.sectionLanguage}</span>
                  <select
                    value={lang}
                    onChange={(e) => void setLanguage(e.target.value === 'ar' ? 'ar' : 'en')}
                    className="mt-1 h-9 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 text-xs text-[var(--text-primary)]"
                  >
                    <option value="en">English (LTR)</option>
                    <option value="ar">العربية (RTL)</option>
                  </select>
                </label>

                <label className="text-xs">
                  <span className="text-[var(--text-secondary)]">{copy.defaultEngineLabel}</span>
                  <select
                    value={preferences.defaultSearchEngineId ?? 'google'}
                    onChange={(e) =>
                      void updatePreferences({ defaultSearchEngineId: e.target.value })
                    }
                    className="mt-1 h-9 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 text-xs text-[var(--text-primary)]"
                  >
                    {allSearchEngines.map((engine) => (
                      <option key={engine.id} value={engine.id}>
                        {engine.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-xs">
                  <span className="text-[var(--text-secondary)]">
                    {copy.visibleShortcutsLabel(preferences.visibleShortcutsLimit ?? 12)}
                  </span>
                  <select
                    value={preferences.visibleShortcutsLimit ?? 12}
                    onChange={(e) =>
                      void updatePreferences({ visibleShortcutsLimit: Number(e.target.value) })
                    }
                    className="mt-1 h-9 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 text-xs text-[var(--text-primary)]"
                  >
                    {[6, 12, 18, 24, 36].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4 text-xs">
                <label className="flex items-center justify-between rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3">
                  <span className="text-[var(--text-primary)]">{copy.use24hClock}</span>
                  <input
                    type="checkbox"
                    checked={preferences.clockFormat24h ?? false}
                    onChange={(e) => void updatePreferences({ clockFormat24h: e.target.checked })}
                  />
                </label>
                <label className="flex items-center justify-between rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3">
                  <span className="text-[var(--text-primary)]">{copy.showSeconds}</span>
                  <input
                    type="checkbox"
                    checked={preferences.showClockSeconds ?? false}
                    onChange={(e) =>
                      void updatePreferences({ showClockSeconds: e.target.checked })
                    }
                  />
                </label>
                <label className="flex items-center justify-between rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3">
                  <span className="text-[var(--text-primary)]">{copy.openSearchNewTab}</span>
                  <input
                    type="checkbox"
                    checked={preferences.searchOpenInNewTab ?? false}
                    onChange={(e) =>
                      void updatePreferences({ searchOpenInNewTab: e.target.checked })
                    }
                  />
                </label>
                <label className="flex items-center justify-between rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3">
                  <span className="text-[var(--text-primary)]">{copy.openShortcutNewTab}</span>
                  <input
                    type="checkbox"
                    checked={preferences.shortcutOpenInNewTab ?? true}
                    onChange={(e) =>
                      void updatePreferences({ shortcutOpenInNewTab: e.target.checked })
                    }
                  />
                </label>
              </div>

              <div className="flex items-center justify-between rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] p-3.5">
                <div className="text-xs">
                  <p className="font-medium text-[var(--text-primary)]">{copy.customEnginesLabel}</p>
                  <p className="text-[var(--text-muted)]">
                    {isAr
                      ? `${customSearchEngines.length} محرك بحث HTTPS مخصص محفوظ`
                      : `${customSearchEngines.length} custom HTTPS engine${customSearchEngines.length === 1 ? '' : 's'} saved`}
                  </p>
                </div>
                <Button size="sm" variant="primary" onClick={() => setManageEnginesOpen(true)}>
                  {copy.manageCustomEngines}
                </Button>
              </div>
            </div>
          )}

          {tab === 'appearance' && (
            <div className="space-y-7">
              {/* Live Mini Preview */}
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-gradient-to-br from-[var(--accent-primary)]/15 via-transparent to-[var(--accent-secondary)]/15 p-4 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                  <span className="font-semibold text-[var(--text-primary)]">{copy.uiLivePreview}</span>
                  <span className="font-mono uppercase">{preferences.uiStyle ?? 'glass'} · {preferences.theme}</span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="ds-glass rounded-[var(--radius-card)] p-3 space-y-1.5 sm:col-span-2">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-primary)]" />
                      <span className="text-xs font-semibold text-[var(--text-primary)]">
                        {isAr ? 'معاينة البطاقات والعناصر' : 'Surface & Card Preview'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {isAr
                        ? 'ينعكس هذا النمط على الشريط السفلي، شريط الصلاة، والويدجت.'
                        : 'Applied live across dock, prayer bar, and workspace widgets.'}
                    </p>
                  </div>
                  <div className="ds-glass rounded-[var(--radius-card)] p-3 flex flex-col justify-between gap-2">
                    <span className="text-[10px] text-[var(--text-muted)]">
                      {isAr ? 'اللون الأساسي' : 'Accent Action'}
                    </span>
                    <span className="inline-flex h-7 items-center justify-center rounded-[var(--radius-control)] bg-[var(--accent-primary)] px-3 text-[11px] font-semibold text-white">
                      {isAr ? 'زر تجريبي' : 'Action'}
                    </span>
                  </div>
                </div>
              </div>

              {/* 8 UI Surface Design Styles */}
              <div className="space-y-3">
                <div>
                  <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                    {copy.uiSurfaceTitle}
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {copy.uiSurfaceDesc}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {UI_STYLE_OPTIONS.map((style) => {
                    const active = (preferences.uiStyle ?? 'glass') === style.id;
                    return (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => void updatePreferences({ uiStyle: style.id })}
                        className={`rounded-xl border p-2.5 text-start cursor-pointer transition-all space-y-2 ${
                          active
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 ring-1 ring-[var(--accent-primary)]/35'
                            : 'border-[var(--border-default)] bg-[var(--bg-secondary)]/55 hover:border-[var(--text-muted)]'
                        }`}
                      >
                        <div
                          className={`h-12 w-full rounded-lg p-2 flex flex-col justify-between ${
                            isLight ? style.previewLightClass : style.previewClass
                          }`}
                        >
                          <div className="h-1.5 w-10 rounded-full bg-[var(--accent-primary)]" />
                          <div className="h-1.5 w-full rounded-full bg-current opacity-20" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-[var(--text-primary)]">
                            {isAr ? style.nameAr : style.nameEn}
                          </p>
                          <p className="line-clamp-2 text-[10px] leading-snug text-[var(--text-muted)]">
                            {isAr ? style.descAr : style.descEn}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Theme Picker */}
              <div className="space-y-3 border-t border-[var(--border-subtle)] pt-5">
                <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  {isAr ? 'السمة اللونية (Theme)' : 'Theme'}
                </h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {THEMES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => void updatePreferences({ theme: item.id })}
                      className={`rounded-xl border p-3 text-start cursor-pointer transition-colors ${
                        preferences.theme === item.id
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12'
                          : 'border-[var(--border-default)] bg-[var(--bg-secondary)]/60 hover:border-[var(--text-muted)]'
                      }`}
                    >
                      <div
                        className="mb-2 flex h-9 w-full items-end rounded-lg border border-[var(--border-subtle)] p-1.5"
                        style={{ backgroundColor: item.preview }}
                      >
                        <div className="h-2.5 w-full rounded" style={{ backgroundColor: item.accentBar }} />
                      </div>
                      <span className="text-xs font-medium text-[var(--text-primary)]">
                        {isAr ? item.nameAr : item.nameEn}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Accent Colors + Custom Picker */}
              <div className="space-y-3 border-t border-[var(--border-subtle)] pt-5">
                <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  {isAr ? 'اللون الأساسي (Accent)' : 'Accent Color'}
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  {ACCENTS.map((a) => (
                    <button
                      key={a.value}
                      type="button"
                      onClick={() => void updatePreferences({ accentColor: a.value })}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs cursor-pointer transition-colors ${
                        preferences.accentColor.toLowerCase() === a.value.toLowerCase()
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 text-[var(--text-primary)] font-medium'
                          : 'border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="h-3.5 w-3.5 rounded-full shadow-inner" style={{ backgroundColor: a.value }} />
                      {a.name}
                    </button>
                  ))}
                  <label className="flex items-center gap-2 rounded-xl border border-[var(--border-default)] px-2.5 py-1 text-xs text-[var(--text-secondary)] cursor-pointer">
                    <input
                      type="color"
                      value={preferences.accentColor}
                      onChange={(e) => void updatePreferences({ accentColor: e.target.value })}
                      className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    <span className="font-mono text-[11px] uppercase">{preferences.accentColor}</span>
                  </label>
                </div>
              </div>

              {/* Detailed Layout & Visual Controls */}
              <div className="grid grid-cols-1 gap-4 border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-2 lg:grid-cols-3">
                <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/55 p-3 text-xs">
                  <span className="text-[var(--text-secondary)]">
                    {isAr ? 'استدارة الزوايا' : 'Border Radius'}
                  </span>
                  <select
                    value={preferences.borderRadius}
                    onChange={(e) =>
                      void updatePreferences({
                        borderRadius: e.target.value as 'sharp' | 'medium' | 'rounded',
                      })
                    }
                    className="mt-2 h-9 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-card)] px-2.5 text-xs text-[var(--text-primary)]"
                  >
                    <option value="sharp">{isAr ? 'حادة (6px)' : 'Sharp (6px)'}</option>
                    <option value="medium">{isAr ? 'متوسطة (12px)' : 'Medium (12px)'}</option>
                    <option value="rounded">{isAr ? 'دائرية ناعمة (18px)' : 'Rounded (18px)'}</option>
                  </select>
                </label>

                <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/55 p-3 text-xs">
                  <span className="text-[var(--text-secondary)]">
                    {isAr ? 'المسافات بين الويدجت' : 'Widget Spacing'}
                  </span>
                  <select
                    value={preferences.widgetSpacing}
                    onChange={(e) =>
                      void updatePreferences({
                        widgetSpacing: e.target.value as 'compact' | 'comfortable' | 'spacious',
                      })
                    }
                    className="mt-2 h-9 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-card)] px-2.5 text-xs text-[var(--text-primary)]"
                  >
                    <option value="compact">{isAr ? 'مضغوط (10px)' : 'Compact (10px)'}</option>
                    <option value="comfortable">{isAr ? 'مريح (16px)' : 'Comfortable (16px)'}</option>
                    <option value="spacious">{isAr ? 'واسع (24px)' : 'Spacious (24px)'}</option>
                  </select>
                </label>

                <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/55 p-3 text-xs">
                  <span className="text-[var(--text-secondary)]">{copy.uiFontScaleLabel}</span>
                  <select
                    value={preferences.uiFontScale ?? 'md'}
                    onChange={(e) =>
                      void updatePreferences({
                        uiFontScale: e.target.value as UiFontScale,
                      })
                    }
                    className="mt-2 h-9 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-card)] px-2.5 text-xs text-[var(--text-primary)]"
                  >
                    <option value="sm">{copy.uiFontSmall}</option>
                    <option value="md">{copy.uiFontMedium}</option>
                    <option value="lg">{copy.uiFontLarge}</option>
                  </select>
                </label>

                <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/55 p-3 text-xs">
                  <div className="flex items-center justify-between text-[var(--text-secondary)]">
                    <span>{isAr ? 'شفافية البطاقات' : 'Card Opacity'}</span>
                    <span className="font-mono text-[var(--text-primary)]">
                      {Math.round(preferences.cardOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.6}
                    max={1}
                    step={0.05}
                    value={preferences.cardOpacity}
                    onChange={(e) =>
                      void updatePreferences({ cardOpacity: Number(e.target.value) })
                    }
                    className="mt-3 w-full accent-[var(--accent-primary)]"
                  />
                </label>

                <label className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/55 p-3 text-xs sm:col-span-2">
                  <div className="flex items-center justify-between text-[var(--text-secondary)]">
                    <span>{copy.uiBlurLabel}</span>
                    <span className="font-mono text-[var(--text-primary)]">
                      {preferences.uiBlur ?? 18}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    step={2}
                    value={preferences.uiBlur ?? 18}
                    onChange={(e) =>
                      void updatePreferences({ uiBlur: Number(e.target.value) })
                    }
                    className="mt-3 w-full accent-[var(--accent-primary)]"
                  />
                </label>
              </div>
            </div>
          )}

          {tab === 'general' && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  {isAr ? 'التفضيلات العامة وتكامل GitHub' : 'General & GitHub Preferences'}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {isAr
                    ? 'إعدادات الفلاتر الافتراضية، مدينة الطقس، وحساب GitHub العام.'
                    : 'Default filters, weather city, and your public GitHub username.'}
                </p>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/55 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <User className="h-4 w-4 text-[var(--accent-primary)]" />
                  <span>{copy.githubProfileLabel}</span>
                </div>
                <Input
                  dir="ltr"
                  value={preferences.githubUsername ?? ''}
                  onChange={(e) => void updatePreferences({ githubUsername: e.target.value })}
                  placeholder="e.g. torvalds"
                  className="max-w-sm"
                />
                <p className="text-[11px] text-[var(--text-muted)]">{copy.githubProfileHint}</p>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/55 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                    <Activity className="h-4 w-4 text-[var(--accent-primary)]" />
                    <span>{isAr ? 'تكامل ActivityWatch المحلي' : 'ActivityWatch Local Integration'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <a
                      href={AW_DOWNLOAD_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--accent-primary)] hover:underline"
                    >
                      <Download className="h-3 w-3" />
                      {isAr ? 'تنزيل' : 'Download'}
                    </a>
                    <a
                      href={AW_GITHUB_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <ExternalLink className="h-3 w-3" />
                      GitHub
                    </a>
                    <a
                      href={`${normalizeAwUrl(preferences.activityWatchUrl)}/#/home`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      {isAr ? 'فتح اللوحة' : 'Open UI'}
                    </a>
                  </div>
                </div>
                <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  {isAr
                    ? 'اربط DevSpace مع برنامج ActivityWatch المثبّت على جهازك لعرض إحصائيات الاستخدام ومزامنة جلسات بومودورو محلياً دون إرسال بياناتك لأي خادم خارجي.'
                    : 'Connect DevSpace to your local ActivityWatch server to view today’s activity stats and sync Pomodoro focus sessions with full local privacy.'}
                </p>
                <label className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]/60 p-2.5 text-xs cursor-pointer">
                  <span className="text-[var(--text-primary)]">
                    {isAr ? 'تفعيل التكامل مع ActivityWatch' : 'Enable ActivityWatch integration'}
                  </span>
                  <input
                    type="checkbox"
                    checked={preferences.activityWatchEnabled ?? false}
                    onChange={(e) =>
                      void updatePreferences({ activityWatchEnabled: e.target.checked })
                    }
                    className="accent-[var(--accent-primary)]"
                  />
                </label>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                  <label className="space-y-1">
                    <span className="text-[var(--text-secondary)]">
                      {isAr ? 'عنوان الخادم المحلي' : 'Local Server URL'}
                    </span>
                    <Input
                      dir="ltr"
                      value={preferences.activityWatchUrl ?? DEFAULT_AW_URL}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (!val.trim() || isSafeActivityWatchUrl(val)) {
                          void updatePreferences({ activityWatchUrl: val });
                        }
                      }}
                      placeholder={DEFAULT_AW_URL}
                    />
                  </label>
                  <label className="flex items-center justify-between self-end rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]/60 px-3 h-9 cursor-pointer">
                    <span className="text-[var(--text-primary)]">
                      {isAr ? 'مزامنة جلسات بومودورو' : 'Sync Pomodoro sessions'}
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
                </div>
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]/50 p-2.5 space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                    <span dir="ltr">aw-server.toml (CORS)</span>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(AW_CORS_SNIPPET);
                        addToast({
                          title: isAr ? 'تم نسخ إعداد CORS' : 'CORS config copied',
                          variant: 'success',
                        });
                      }}
                      className="text-[var(--accent-primary)] hover:underline cursor-pointer"
                    >
                      {isAr ? 'نسخ' : 'Copy'}
                    </button>
                  </div>
                  <pre dir="ltr" className="overflow-x-auto font-mono text-[10px] text-[var(--text-secondary)]">
                    {AW_CORS_SNIPPET}
                  </pre>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="text-xs">
                  <span className="text-[var(--text-secondary)]">
                    {isAr ? 'فلتر اللغة البرمجية الافتراضي' : 'Default Technology Filter'}
                  </span>
                  <Input
                    value={preferences.defaultLanguageFilter}
                    onChange={(e) =>
                      void updatePreferences({ defaultLanguageFilter: e.target.value })
                    }
                    className="mt-1"
                  />
                </label>
                <label className="text-xs">
                  <span className="text-[var(--text-secondary)]">
                    {isAr ? 'مدينة الطقس الافتراضية' : 'Default Weather City'}
                  </span>
                  <Input
                    value={preferences.weatherCity}
                    onChange={(e) => void updatePreferences({ weatherCity: e.target.value })}
                    className="mt-1"
                  />
                </label>
              </div>
            </div>
          )}

          {tab === 'workspace' && (
            <div className="space-y-4">
              <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                {isAr ? 'سلوك مساحة العمل والويدجت' : 'Sidebar & Workspace Behavior'}
              </h2>
              <label className="flex items-center justify-between rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 p-3.5 text-xs cursor-pointer">
                <span className="text-[var(--text-primary)]">
                  {isAr
                    ? 'طي الشريط الجانبي افتراضياً على سطح المكتب'
                    : 'Collapse sidebar by default on desktop'}
                </span>
                <input
                  type="checkbox"
                  checked={preferences.sidebarCollapsed}
                  onChange={(e) => void updatePreferences({ sidebarCollapsed: e.target.checked })}
                  className="accent-[var(--accent-primary)]"
                />
              </label>
              <label className="flex items-center justify-between rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 p-3.5 text-xs cursor-pointer">
                <span className="text-[var(--text-primary)]">
                  {isAr
                    ? 'طي اختصارات الوصول السريع إلى صف واحد افتراضياً'
                    : 'Collapse Quick Access shortcuts to a single row by default'}
                </span>
                <input
                  type="checkbox"
                  checked={preferences.shortcutsCollapsed ?? true}
                  onChange={(e) => void updatePreferences({ shortcutsCollapsed: e.target.checked })}
                  className="accent-[var(--accent-primary)]"
                />
              </label>
            </div>
          )}

          {tab === 'storage' && (
            <div className="space-y-4">
              <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                {isAr ? 'التخزين المحلي (IndexedDB)' : 'Local IndexedDB Storage'}
              </h2>

              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/70 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-[var(--text-primary)] font-medium">
                    <HardDrive className="h-4 w-4 text-[var(--accent-primary)]" />
                    <span>
                      {isAr ? 'استخدام مساحة المتصفح' : 'Browser Storage Usage'}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                    {formatBytes(storageQuota.usageBytes)} / {formatBytes(storageQuota.quotaBytes)}
                  </span>
                </div>
                {storageQuota.usageBytes !== null && storageQuota.quotaBytes !== null && storageQuota.quotaBytes > 0 && (
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-card)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
                      style={{
                        width: `${Math.min(100, Math.max(1, (storageQuota.usageBytes / storageQuota.quotaBytes) * 100))}%`,
                      }}
                    />
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="text-[var(--text-muted)]">
                    {storageQuota.persisted === true
                      ? isAr
                        ? 'التخزين الدائم مفعّل — بياناتك محمية من المسح التلقائي.'
                        : 'Persistent storage active — protected from automatic eviction.'
                      : isAr
                        ? 'التخزين الدائم غير مفعّل بعد (يُنصح بتفعيله لحفظ الملفات المحلية).'
                        : 'Persistent storage is not yet enabled (recommended for local audio/wallpapers).'}
                  </span>
                  {storageQuota.persisted !== true && (
                    <Button size="sm" variant="secondary" onClick={() => void handleRequestPersist()}>
                      <Shield className="h-3.5 w-3.5" />
                      {isAr ? 'تفعيل التخزين الدائم' : 'Enable Persistent Storage'}
                    </Button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs tabular-nums">
                {[
                  { label: isAr ? 'مساحات العمل' : 'Workspaces', val: counts.workspaces },
                  { label: isAr ? 'الويدجت' : 'Widget Instances', val: counts.widgets },
                  { label: isAr ? 'الاختصارات' : 'Quick Shortcuts', val: counts.shortcuts },
                  { label: isAr ? 'قائمة القراءة' : 'Read Later', val: counts.readLater },
                  { label: isAr ? 'مصادر RSS' : 'RSS Feeds', val: counts.rssFeeds },
                  { label: isAr ? 'محركات البحث' : 'Custom Engines', val: counts.searchEngines },
                  { label: isAr ? 'الخلفيات المحلية' : 'Local Wallpapers', val: counts.wallpapers },
                  { label: isAr ? 'ملفات الأذان المحلية' : 'Saved Adhan Audio', val: counts.adhanAudio },
                  { label: isAr ? 'الإشارات المرجعية' : 'Bookmarks', val: counts.bookmarks },
                  { label: isAr ? 'الملاحظات' : 'Notes', val: counts.notes },
                  { label: isAr ? 'المهام' : 'Tasks', val: counts.tasks },
                  { label: isAr ? 'المقتطفات' : 'Snippets', val: counts.snippets },
                  { label: isAr ? 'ذاكرة التخزين المؤقت' : 'Cached API Responses', val: counts.cached },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 p-3"
                  >
                    <p className="text-[var(--text-muted)]">{stat.label}</p>
                    <p className="mt-1 font-mono text-lg font-semibold text-[var(--text-primary)]">
                      {stat.val}
                    </p>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button size="sm" variant="secondary" onClick={() => void handleClearCache()}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  {isAr ? 'مسح ذاكرة API المؤقتة' : 'Clear Cached API Responses'}
                </Button>
                <Button size="sm" variant="danger" onClick={() => setClearConfirmOpen(true)}>
                  <Trash2 className="h-3.5 w-3.5" />
                  {isAr ? 'مسح جميع البيانات المحلية' : 'Clear All Local Data'}
                </Button>
              </div>
            </div>
          )}

          {tab === 'backup' && (
            <div className="space-y-4">
              <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                {isAr ? 'النسخ الاحتياطي والاستعادة (JSON)' : 'JSON Backup & Restore'}
              </h2>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {isAr
                  ? 'تُحفظ جميع بيانات DevSpace محلياً داخل متصفحك فقط ولا يتم رفعها لأي خادم. يمكنك تصدير نسخة احتياطية JSON لنقل مساحتك أو حفظها.'
                  : 'All DevSpace data stays strictly inside this browser’s IndexedDB and is not automatically synced across devices. Export a JSON backup file to archive or transfer your workspace.'}
              </p>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">
                  {isAr ? 'آخر نسخة احتياطية:' : 'Last exported backup:'}
                </span>
                <span className="font-mono text-[var(--text-primary)]">
                  {lastBackupAt
                    ? new Date(lastBackupAt).toLocaleString(isAr ? 'ar' : undefined)
                    : isAr
                      ? 'لم يتم التصدير بعد'
                      : 'Never exported yet'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary" onClick={() => void handleExport()}>
                  <Download className="h-4 w-4" />
                  {isAr ? 'تصدير نسخة JSON' : 'Export JSON Backup'}
                </Button>

                <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]">
                  <Upload className="h-4 w-4" />
                  <span>{isAr ? 'استيراد نسخة JSON' : 'Import Backup JSON'}</span>
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={(e) => void handleFileSelect(e)}
                    className="hidden"
                  />
                </label>
              </div>

              {importError && <p className="text-xs text-[var(--status-error)]">{importError}</p>}

              {pendingBackup && (
                <div className="rounded-[var(--radius-control)] border border-[var(--status-warning)]/40 bg-[var(--status-warning)]/10 p-4 space-y-3">
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    {isAr
                      ? `جاهز لاستعادة النسخة الاحتياطية من ${new Date(pendingBackup.exportedAt).toLocaleString('ar')}`
                      : `Ready to restore backup from ${new Date(pendingBackup.exportedAt).toLocaleString()}`}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {isAr
                      ? `تحتوي على ${pendingBackup.data.workspaces.length} مساحات عمل، ${pendingBackup.data.widgetInstances.length} ويدجت، ${pendingBackup.data.bookmarks.length} إشارات، و${pendingBackup.data.notes.length} ملاحظات. ستستبدل البيانات المحلية الحالية.`
                      : `Contains ${pendingBackup.data.workspaces.length} workspaces, ${pendingBackup.data.widgetInstances.length} widgets, ${pendingBackup.data.bookmarks.length} bookmarks, and ${pendingBackup.data.notes.length} notes. Restoring will replace current local data.`}
                  </p>
                  <div className="flex gap-2">
                    <Button size="sm" variant="primary" onClick={() => void confirmRestore()}>
                      {isAr ? 'تأكيد الاستعادة' : 'Confirm Restore'}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setPendingBackup(null)}>
                      {copy.cancel}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'shortcuts' && (
            <div className="space-y-3">
              <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                {isAr ? 'اختصارات لوحة المفاتيح' : 'Keyboard Shortcuts'}
              </h2>
              <div className="divide-y divide-[var(--border-subtle)] text-xs">
                {[
                  {
                    keys: '/',
                    action: isAr ? 'التركيز على شريط البحث في صفحة البداية' : 'Focus Start Page Search Bar',
                  },
                  {
                    keys: 'Ctrl / Cmd + K',
                    action: isAr ? 'فتح لوحة الأوامر السريعة' : 'Open Global Command Palette',
                  },
                  {
                    keys: 'Escape',
                    action: isAr ? 'مسح البحث أو إغلاق النافذة النشطة' : 'Clear search or close active dialog',
                  },
                  {
                    keys: 'Arrow Up / Down',
                    action: isAr ? 'التنقل داخل لوحة الأوامر' : 'Navigate commands inside Command Palette',
                  },
                  {
                    keys: 'Enter',
                    action: isAr ? 'تنفيذ البحث أو الأمر المحدد' : 'Submit search or execute selected command',
                  },
                ].map((row) => (
                  <div key={row.keys} className="flex items-center justify-between py-2.5">
                    <span className="text-[var(--text-secondary)]">{row.action}</span>
                    <kbd dir="ltr" className="rounded border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 py-1 font-mono text-[11px] text-[var(--text-primary)]">
                      {row.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'privacy' && (
            <div className="space-y-4 text-xs leading-relaxed text-[var(--text-secondary)]">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <Shield className="h-4 w-4 text-[var(--status-success)]" />
                <span>
                  {isAr ? 'خصوصية محلية بالكامل (Local-First)' : 'Local-First Privacy Architecture'}
                </span>
              </div>
              <p>
                {isAr
                  ? 'يعمل DevSpace بالكامل داخل متصفحك دون خوادم خلفية أو تتبع أو تحليلات أو إعلانات. جميع ملفاتك وتفضيلاتك تبقى حصرياً داخل قاعدة بيانات IndexedDB على جهازك، ويمكنك تصديرها أو حذفها بالكامل في أي وقت.'
                  : 'DevSpace runs entirely inside your browser with zero backend servers, zero tracking, and zero telemetry. Everything you save stays strictly in local IndexedDB storage on your device and can be exported or wiped at any time.'}
              </p>

              <div className="space-y-2.5">
                <h3 className="font-display text-xs font-semibold text-[var(--text-primary)]">
                  {isAr
                    ? 'البيانات التي يتم حفظها محلياً لتسريع التجربة والعمل دون إنترنت'
                    : 'What Data Is Saved Locally for Speed & Offline Access'}
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {(isAr
                    ? [
                        {
                          title: 'الخلفيات المختارة والمحلية',
                          desc: 'عند اختيار خلفية من المعرض المجاني أو رابط HTTPS أو رفع صورة، يتم تنزيلها وحفظها على جهازك (عندما يسمح المصدر) لتفتح فوراً وبأقل استهلاك للشبكة.',
                        },
                        {
                          title: 'ملفات الأذان الصوتية',
                          desc: 'أصوات الأذان المكي والمدني وأي ملف صوتي ترفعه تُحفظ محلياً في IndexedDB لتعمل تلقائياً حتى دون اتصال بالإنترنت.',
                        },
                        {
                          title: 'أوقات الصلاة والموقع',
                          desc: 'يُحفظ جدول الصلاة اليومي وإعدادات المدينة/الدولة محلياً لتحديث العد التنازلي بسرعة وتفادي تكرار الطلبات.',
                        },
                        {
                          title: 'ذاكرة الأخبار و RSS و API',
                          desc: 'يتم تخزين ردود GitHub وHacker News وnpm وPyPI وموجز RSS والطقس مؤقتاً (Cache) لتسريع الفتح وتقليل استهلاك الحصة.',
                        },
                        {
                          title: 'قائمة القراءة السريعة',
                          desc: 'المقالات والروابط المحفوظة في قائمة القراءة تُخزّن محلياً داخل المتصفح ولا تُغادر جهازك.',
                        },
                        {
                          title: 'إعدادات ActivityWatch',
                          desc: 'يُحفظ رابط الخادم المحلي (مثل localhost:5600) وتفضيل مزامنة بومودورو محلياً فقط، ويتصل المتصفح مباشرة ببرنامجك على الجهاز.',
                        },
                      ]
                    : [
                        {
                          title: 'Selected & Local Wallpapers',
                          desc: 'Wallpapers chosen from the free gallery, pasted HTTPS URLs, or uploaded from disk are automatically downloaded and cached locally (when CORS permits) for instant offline loading.',
                        },
                        {
                          title: 'Adhan Audio Files',
                          desc: 'Makkah/Madinah Adhan audio and any custom audio files you upload are stored in IndexedDB for reliable offline playback.',
                        },
                        {
                          title: 'Prayer Times & Location',
                          desc: 'Your selected country/city and daily AlAdhan schedule are cached locally so the countdown runs smoothly without redundant requests.',
                        },
                        {
                          title: 'RSS & External API Caches',
                          desc: 'Responses from GitHub, Hacker News, npm, PyPI, DEV, Open-Meteo, and your RSS feeds are cached temporarily to speed up startup.',
                        },
                        {
                          title: 'Read Later List',
                          desc: 'Saved reading list articles and links stay strictly inside your browser and never leave your device.',
                        },
                        {
                          title: 'ActivityWatch Preferences',
                          desc: 'Your local server URL (e.g. localhost:5600) and Pomodoro sync toggle stay local; requests go directly to ActivityWatch on your machine.',
                        },
                      ]
                  ).map((item) => (
                    <div
                      key={item.title}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/55 p-3 space-y-1"
                    >
                      <p className="font-semibold text-[var(--text-primary)]">{item.title}</p>
                      <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                        {item.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <p className="text-[11px] text-[var(--text-muted)]">
                {isAr
                  ? 'يمكنك مسح ذاكرة التخزين المؤقت أو حذف جميع البيانات المحلية من تبويب «التخزين المحلي» أو تصدير نسخة احتياطية JSON من تبويب «النسخ الاحتياطي».'
                  : 'You can clear cached API/RSS responses or wipe all local data from Data & Storage, or export a JSON backup anytime from Backup & Restore.'}
              </p>
            </div>
          )}

          {tab === 'about' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                  DevSpace <span className="font-mono text-xs font-normal text-[var(--text-muted)]">v{APP_VERSION}</span>
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  {isAr ? 'مساحتك الخاصة. أسلوب عملك. DevSpace.' : 'Your Workspace. Your Workflow. Your DevSpace.'}
                </p>
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {isAr
                  ? 'نظام تشغيل شخصي للمطور وصفحة بداية متكاملة للمتصفح تدعم العربية، الخلفيات المحلية، أوقات الصلاة والأذان، مشغل القرآن الكريم بدون فواصل، بومودورو مع أصوات التركيز، قائمة القراءة السريعة، وملف GitHub الشخصي.'
                  : 'Personal Developer Operating System and browser start page built with React, TypeScript, Tailwind CSS, Dexie.js, Zustand, dnd-kit, CodeMirror, and Vite PWA.'}
              </p>
              {renderUpdateCard()}
              <PWAInstallButton />
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={clearConfirmOpen}
        onOpenChange={setClearConfirmOpen}
        title={isAr ? 'مسح جميع البيانات المحلية؟' : 'Clear All Local Data?'}
        description={
          isAr
            ? 'سيؤدي هذا إلى حذف جميع مساحات العمل والملاحظات والمهام والاختصارات والخلفيات والتفضيلات نهائياً واستعادة الإعدادات الافتراضية.'
            : 'This permanently erases all local workspaces, notes, tasks, bookmarks, snippets, shortcuts, custom search engines, and preferences, then restores clean starter defaults.'
        }
        confirmLabel={isAr ? 'مسح وإعادة ضبط' : 'Clear & Reset'}
        danger
        onConfirm={handleClearAllData}
      />

      <CustomEnginesModal open={manageEnginesOpen} onOpenChange={setManageEnginesOpen} />
    </div>
  );
};
