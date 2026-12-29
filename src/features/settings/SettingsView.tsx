import React, { useEffect, useState } from 'react';
import {
  Check,
  Chrome,
  Copy,
  Download,
  Languages,
  Moon,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Sun,
  Trash2,
  Upload,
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
  DEVSPACE_PUBLIC_URL,
  downloadChromeManifestJson,
  downloadChromeRedirectHtml,
  downloadChromeRedirectManifestJson,
} from '@/src/lib/chromeExtension';
import { t } from '@/src/lib/i18n';
import { Button, ConfirmDialog, Input } from '@/src/components/ui/Primitives';
import { PWAInstallButton } from '@/src/components/ui/PWAInstallButton';
import type { ThemeId } from '@/src/types';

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

const THEMES: Array<{ id: ThemeId; name: string; preview: string }> = [
  { id: 'dark-premium', name: 'Dark Premium', preview: '#080B12' },
  { id: 'midnight-blue', name: 'Midnight Blue', preview: '#060913' },
  { id: 'graphite', name: 'Graphite', preview: '#0C0D10' },
  { id: 'light', name: 'Light', preview: '#F8FAFC' },
];

const ACCENTS = [
  { name: 'Blue', value: '#3B82F6' },
  { name: 'Cyan', value: '#06B6D4' },
  { name: 'Violet', value: '#8B5CF6' },
  { name: 'Emerald', value: '#10B981' },
  { name: 'Amber', value: '#F59E0B' },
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
    setBrowserPromptOpen,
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
    notes: 0,
    tasks: 0,
    snippets: 0,
    shortcuts: 0,
    searchEngines: 0,
    wallpapers: 0,
    cached: 0,
  });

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
      notes,
      tasks,
      snippets,
      shortcuts,
      searchEngines,
      wallpapers,
      cached,
    ] = await Promise.all([
      db.workspaces.count(),
      db.widgetInstances.count(),
      db.bookmarks.count(),
      db.notes.count(),
      db.tasks.count(),
      db.snippets.count(),
      db.shortcuts.count(),
      db.searchEngines.count(),
      db.wallpapers.count(),
      cacheRepo.count(),
    ]);
    setCounts({
      workspaces,
      widgets,
      bookmarks,
      notes,
      tasks,
      snippets,
      shortcuts,
      searchEngines,
      wallpapers,
      cached,
    });
  };

  useEffect(() => {
    void loadStorageStats();
  }, [tab]);

  const handleExport = async () => {
    const payload = await backupRepo.exportBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `devspace-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    addToast({ title: 'Backup exported', variant: 'success' });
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
    addToast({ title: 'Backup restored successfully', variant: 'success' });
  };

  const handleClearCache = async () => {
    await cacheRepo.clearAll();
    await loadStorageStats();
    addToast({ title: 'API response cache cleared', variant: 'info' });
  };

  const handleClearAllData = async () => {
    await backupRepo.clearAllLocalData(true);
    await init();
    await loadStorageStats();
    addToast({ title: 'Local data reset to defaults', variant: 'info' });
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
        <nav className="flex flex-row lg:flex-col gap-1 overflow-x-auto rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-2 h-fit">
          {(
            [
              { id: 'start-page', label: lang === 'ar' ? 'صفحة البداية والخلفيات' : 'Start Page & Wallpapers' },
              { id: 'prayer', label: copy.prayerTabLabel },
              { id: 'chrome', label: copy.chromeTabLabel },
              { id: 'appearance', label: lang === 'ar' ? 'المظهر' : 'Appearance' },
              { id: 'general', label: lang === 'ar' ? 'عام والواجهات' : 'General & APIs' },
              { id: 'workspace', label: lang === 'ar' ? 'مساحة العمل' : 'Workspace & Widgets' },
              { id: 'storage', label: lang === 'ar' ? 'التخزين المحلي' : 'Data & Storage' },
              { id: 'backup', label: lang === 'ar' ? 'النسخ الاحتياطي' : 'Backup & Restore' },
              { id: 'shortcuts', label: lang === 'ar' ? 'اختصارات لوحة المفاتيح' : 'Keyboard Shortcuts' },
              { id: 'privacy', label: lang === 'ar' ? 'الخصوصية' : 'Privacy' },
              { id: 'about', label: lang === 'ar' ? 'حول و PWA' : 'About & PWA' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-[var(--radius-control)] px-3 py-2 text-start text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                tab === item.id
                  ? 'bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="lg:col-span-3 rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)]/90 backdrop-blur-md p-5 space-y-6">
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
                <Button size="sm" variant="secondary" onClick={() => setBrowserPromptOpen(true)}>
                  {copy.chromeOpenSetupGuide}
                </Button>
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
                  <span className="text-[var(--text-primary)]">Open new shortcuts in a new tab</span>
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
                  <p className="font-medium text-[var(--text-primary)]">Custom Search Engines</p>
                  <p className="text-[var(--text-muted)]">
                    {customSearchEngines.length} custom HTTPS engine{customSearchEngines.length === 1 ? '' : 's'} saved
                  </p>
                </div>
                <Button size="sm" variant="primary" onClick={() => setManageEnginesOpen(true)}>
                  Manage Engines
                </Button>
              </div>
            </div>
          )}

          {tab === 'appearance' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">Theme</h2>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => void updatePreferences({ theme: t.id })}
                      className={`rounded-[var(--radius-control)] border p-3 text-left cursor-pointer transition-colors ${
                        preferences.theme === t.id
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10'
                          : 'border-[var(--border-default)] bg-[var(--bg-secondary)]'
                      }`}
                    >
                      <div
                        className="mb-2 h-8 w-full rounded border border-[var(--border-subtle)]"
                        style={{ backgroundColor: t.preview }}
                      />
                      <span className="text-xs font-medium text-[var(--text-primary)]">{t.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  Accent Color
                </h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {ACCENTS.map((a) => (
                    <button
                      key={a.value}
                      type="button"
                      onClick={() => void updatePreferences({ accentColor: a.value })}
                      className={`flex items-center gap-2 rounded-[var(--radius-control)] border px-3 py-1.5 text-xs cursor-pointer ${
                        preferences.accentColor === a.value
                          ? 'border-[var(--accent-primary)] text-[var(--text-primary)]'
                          : 'border-[var(--border-default)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <span className="h-3 w-3 rounded-full" style={{ backgroundColor: a.value }} />
                      {a.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <label className="text-xs">
                  <span className="text-[var(--text-secondary)]">Border Radius</span>
                  <select
                    value={preferences.borderRadius}
                    onChange={(e) =>
                      void updatePreferences({
                        borderRadius: e.target.value as 'sharp' | 'medium' | 'rounded',
                      })
                    }
                    className="mt-1.5 h-9 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs text-[var(--text-primary)]"
                  >
                    <option value="sharp">Sharp (6px)</option>
                    <option value="medium">Medium (12px)</option>
                    <option value="rounded">Rounded (18px)</option>
                  </select>
                </label>

                <label className="text-xs">
                  <span className="text-[var(--text-secondary)]">Widget Spacing</span>
                  <select
                    value={preferences.widgetSpacing}
                    onChange={(e) =>
                      void updatePreferences({
                        widgetSpacing: e.target.value as 'compact' | 'comfortable' | 'spacious',
                      })
                    }
                    className="mt-1.5 h-9 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs text-[var(--text-primary)]"
                  >
                    <option value="compact">Compact (10px)</option>
                    <option value="comfortable">Comfortable (16px)</option>
                    <option value="spacious">Spacious (24px)</option>
                  </select>
                </label>

                <label className="text-xs">
                  <span className="text-[var(--text-secondary)]">
                    Card Opacity ({Math.round(preferences.cardOpacity * 100)}%)
                  </span>
                  <input
                    type="range"
                    min={0.75}
                    max={1}
                    step={0.05}
                    value={preferences.cardOpacity}
                    onChange={(e) =>
                      void updatePreferences({ cardOpacity: Number(e.target.value) })
                    }
                    className="mt-3 w-full"
                  />
                </label>
              </div>
            </div>
          )}

          {tab === 'general' && (
            <div className="space-y-4">
              <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                General & API Preferences
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="text-xs">
                  <span className="text-[var(--text-secondary)]">Default Technology Filter</span>
                  <Input
                    value={preferences.defaultLanguageFilter}
                    onChange={(e) =>
                      void updatePreferences({ defaultLanguageFilter: e.target.value })
                    }
                    className="mt-1"
                  />
                </label>
                <label className="text-xs">
                  <span className="text-[var(--text-secondary)]">Default Weather City</span>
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
                Sidebar & Workspace Behavior
              </h2>
              <label className="flex items-center justify-between rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3 text-xs">
                <span className="text-[var(--text-primary)]">Collapse sidebar by default on desktop</span>
                <input
                  type="checkbox"
                  checked={preferences.sidebarCollapsed}
                  onChange={(e) => void updatePreferences({ sidebarCollapsed: e.target.checked })}
                />
              </label>
            </div>
          )}

          {tab === 'storage' && (
            <div className="space-y-4">
              <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                Local IndexedDB Storage
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs tabular-nums">
                {[
                  { label: 'Workspaces', val: counts.workspaces },
                  { label: 'Widget Instances', val: counts.widgets },
                  { label: 'Quick Shortcuts', val: counts.shortcuts },
                  { label: 'Custom Engines', val: counts.searchEngines },
                  { label: 'Local Wallpapers', val: counts.wallpapers },
                  { label: 'Bookmarks', val: counts.bookmarks },
                  { label: 'Notes', val: counts.notes },
                  { label: 'Tasks', val: counts.tasks },
                  { label: 'Snippets', val: counts.snippets },
                  { label: 'Cached API Responses', val: counts.cached },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3"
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
                  Clear Cached API Responses
                </Button>
                <Button size="sm" variant="danger" onClick={() => setClearConfirmOpen(true)}>
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear All Local Data
                </Button>
              </div>
            </div>
          )}

          {tab === 'backup' && (
            <div className="space-y-4">
              <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                JSON Backup & Restore
              </h2>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                All DevSpace data stays strictly inside this browser’s IndexedDB and is not automatically synced across devices. Export a JSON backup file to archive or transfer your workspace.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary" onClick={() => void handleExport()}>
                  <Download className="h-4 w-4" />
                  Export JSON Backup
                </Button>

                <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]">
                  <Upload className="h-4 w-4" />
                  <span>Import Backup JSON</span>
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
                    Ready to restore backup from {new Date(pendingBackup.exportedAt).toLocaleString()}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Contains {pendingBackup.data.workspaces.length} workspaces,{' '}
                    {pendingBackup.data.widgetInstances.length} widgets,{' '}
                    {pendingBackup.data.bookmarks.length} bookmarks, and{' '}
                    {pendingBackup.data.notes.length} notes. Restoring will replace current local data.
                  </p>
                  <div className="flex gap-2">
                    <Button size="sm" variant="primary" onClick={() => void confirmRestore()}>
                      Confirm Restore
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setPendingBackup(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'shortcuts' && (
            <div className="space-y-3">
              <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                Keyboard Shortcuts
              </h2>
              <div className="divide-y divide-[var(--border-subtle)] text-xs">
                {[
                  { keys: '/', action: 'Focus Start Page Search Bar' },
                  { keys: 'Ctrl / Cmd + K', action: 'Open Global Command Palette' },
                  { keys: 'Escape', action: 'Clear search or close active dialog' },
                  { keys: 'Arrow Up / Down', action: 'Navigate commands inside Command Palette' },
                  { keys: 'Enter', action: 'Submit search or execute selected command' },
                ].map((row) => (
                  <div key={row.keys} className="flex items-center justify-between py-2.5">
                    <span className="text-[var(--text-secondary)]">{row.action}</span>
                    <kbd className="rounded border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 py-1 font-mono text-[11px] text-[var(--text-primary)]">
                      {row.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'privacy' && (
            <div className="space-y-3 text-xs leading-relaxed text-[var(--text-secondary)]">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <Shield className="h-4 w-4 text-[var(--status-success)]" />
                <span>Local-First Privacy Architecture</span>
              </div>
              <p>
                DevSpace runs entirely in your browser with zero backend servers, zero user tracking, and zero telemetry uploads. Personal notes, tasks, bookmarks, snippets, and saved API requests remain strictly in local IndexedDB storage.
              </p>
              <p>
                External feeds (GitHub REST API, Hacker News, npm Registry, PyPI, DEV/Forem, and Open-Meteo) are queried directly from your browser using public endpoints and cached locally to minimize network requests and support offline review.
              </p>
            </div>
          )}

          {tab === 'about' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-base font-bold text-[var(--text-primary)]">DevSpace</h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Your Workspace. Your Workflow. Your DevSpace.
                </p>
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Personal Developer Operating System built with React, TypeScript, Tailwind CSS, Dexie.js, Zustand, dnd-kit, CodeMirror, and Vite PWA.
              </p>
              <PWAInstallButton />
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={clearConfirmOpen}
        onOpenChange={setClearConfirmOpen}
        title="Clear All Local Data?"
        description="This permanently erases all local workspaces, notes, tasks, bookmarks, snippets, shortcuts, custom search engines, and preferences, then restores clean starter defaults."
        confirmLabel="Clear & Reset"
        danger
        onConfirm={handleClearAllData}
      />

      <CustomEnginesModal open={manageEnginesOpen} onOpenChange={setManageEnginesOpen} />
    </div>
  );
};
