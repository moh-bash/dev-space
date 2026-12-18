import React, { useEffect, useState } from 'react';
import { Download, RotateCcw, Shield, Trash2, Upload } from 'lucide-react';
import {
  backupRepo,
  cacheRepo,
  type DevSpaceBackup,
} from '@/src/database/repositories';
import { db } from '@/src/database/db';
import { useAppStore } from '@/src/stores/appStore';
import { Button, ConfirmDialog, Input } from '@/src/components/ui/Primitives';
import { PWAInstallButton } from '@/src/components/ui/PWAInstallButton';
import type { ThemeId } from '@/src/types';

type SettingsTab =
  | 'general'
  | 'appearance'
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
  const { preferences, updatePreferences, init, addToast } = useAppStore();
  const [tab, setTab] = useState<SettingsTab>('appearance');

  const [counts, setCounts] = useState({
    workspaces: 0,
    widgets: 0,
    bookmarks: 0,
    notes: 0,
    tasks: 0,
    snippets: 0,
    cached: 0,
  });

  const [pendingBackup, setPendingBackup] = useState<DevSpaceBackup | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const loadStorageStats = async () => {
    const [workspaces, widgets, bookmarks, notes, tasks, snippets, cached] = await Promise.all([
      db.workspaces.count(),
      db.widgetInstances.count(),
      db.bookmarks.count(),
      db.notes.count(),
      db.tasks.count(),
      db.snippets.count(),
      cacheRepo.count(),
    ]);
    setCounts({ workspaces, widgets, bookmarks, notes, tasks, snippets, cached });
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
      <div>
        <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">Settings</h1>
        <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
          Customize appearance, workspace behavior, local storage, and backups.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        <nav className="flex flex-row lg:flex-col gap-1 overflow-x-auto rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-2 h-fit">
          {(
            [
              { id: 'appearance', label: 'Appearance' },
              { id: 'general', label: 'General & APIs' },
              { id: 'workspace', label: 'Workspace & Widgets' },
              { id: 'storage', label: 'Data & Storage' },
              { id: 'backup', label: 'Backup & Restore' },
              { id: 'shortcuts', label: 'Keyboard Shortcuts' },
              { id: 'privacy', label: 'Privacy' },
              { id: 'about', label: 'About & PWA' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-[var(--radius-control)] px-3 py-2 text-left text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                tab === item.id
                  ? 'bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="lg:col-span-3 rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-5 space-y-6">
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
                  { keys: 'Ctrl / Cmd + K', action: 'Open Global Command Palette' },
                  { keys: 'Escape', action: 'Close active dialog or command palette' },
                  { keys: 'Arrow Up / Down', action: 'Navigate commands inside Command Palette' },
                  { keys: 'Enter', action: 'Execute selected command' },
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
        description="This permanently erases all local workspaces, notes, tasks, bookmarks, snippets, and preferences, then restores clean starter defaults."
        confirmLabel="Clear & Reset"
        danger
        onConfirm={handleClearAllData}
      />
    </div>
  );
};
