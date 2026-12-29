import React, { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAppStore } from '@/src/stores/appStore';
import { AppShell } from '@/src/components/layout/AppShell';
import { CommandPalette } from '@/src/components/navigation/CommandPalette';
import { CustomizeDrawer } from '@/src/features/dashboard/CustomizeDrawer';
import { ToastViewport } from '@/src/components/ui/Primitives';
import { OfflineIndicator } from '@/src/components/ui/OfflineBanner';
import { playStartupSound } from '@/src/lib/startupSound';
import { MySpaceView } from '@/src/features/dashboard/MySpaceView';
import { DeveloperHubView } from '@/src/features/developer-hub/DeveloperHubView';
import { ToolsView } from '@/src/features/tools/ToolsView';
import { ApiExplorerView } from '@/src/features/api-explorer/ApiExplorerView';
import { LibraryView } from '@/src/features/library/LibraryView';
import { ActivityWatchView } from '@/src/features/activity-watch/ActivityWatchView';
import { WidgetStudioView } from '@/src/features/widget-studio/WidgetStudioView';
import { SettingsView } from '@/src/features/settings/SettingsView';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  const initialized = useAppStore((s) => s.initialized);
  const initError = useAppStore((s) => s.initError);
  const activeSection = useAppStore((s) => s.activeSection);
  const init = useAppStore((s) => s.init);
  const resetAndRecover = useAppStore((s) => s.resetAndRecover);
  const preferences = useAppStore((s) => s.preferences);

  useEffect(() => {
    void init();
  }, [init]);

  useEffect(() => {
    if (!initialized) return;
    void playStartupSound({
      mode: preferences.startupSoundMode ?? 'chime',
      ayahId: preferences.startupSoundAyah ?? '1:1',
      volume: preferences.startupSoundVolume ?? 0.6,
    });
  }, [initialized, preferences.startupSoundMode, preferences.startupSoundAyah, preferences.startupSoundVolume]);

  if (initError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-main)] p-6 text-[var(--text-primary)]">
        <div className="w-full max-w-md rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-6 space-y-4">
          <div className="flex items-center gap-3">
            <img src="/icon.svg" alt="DevSpace" className="h-9 w-9 rounded-lg" />
            <div>
              <h1 className="font-display text-base font-bold text-[var(--text-primary)]">
                Unable to initialize local workspace
              </h1>
              <p className="text-xs text-[var(--text-secondary)]">
                DevSpace requires browser IndexedDB storage to keep your data locally.
              </p>
            </div>
          </div>
          <div className="rounded-[var(--radius-control)] border border-[var(--status-error)]/30 bg-[var(--status-error)]/10 p-3 text-xs text-[var(--text-primary)]">
            {initError}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void init()}
              className="h-9 rounded-[var(--radius-control)] bg-[var(--accent-primary)] px-4 text-xs font-medium text-white hover:bg-[var(--accent-hover)] cursor-pointer"
            >
              Retry Initialization
            </button>
            <button
              type="button"
              onClick={() => void resetAndRecover()}
              className="h-9 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 text-xs font-medium text-[var(--status-warning)] hover:bg-[var(--bg-surface)] cursor-pointer"
            >
              Reset Local Database
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!initialized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-main)] text-[var(--text-secondary)]">
        <div className="flex flex-col items-center gap-3">
          <img src="/icon.svg" alt="DevSpace" className="h-10 w-10 rounded-lg" />
          <p className="font-display text-sm font-medium text-[var(--text-primary)]">
            Loading DevSpace workspace...
          </p>
        </div>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AppShell>
        {activeSection === 'my-space' && <MySpaceView />}
        {activeSection === 'developer-hub' && <DeveloperHubView />}
        {activeSection === 'tools' && <ToolsView />}
        {activeSection === 'api-explorer' && <ApiExplorerView />}
        {activeSection === 'library' && <LibraryView />}
        {activeSection === 'activity-watch' && <ActivityWatchView />}
        {activeSection === 'widget-studio' && <WidgetStudioView />}
        {activeSection === 'settings' && <SettingsView />}
      </AppShell>
      <CommandPalette />
      <CustomizeDrawer />
      <ToastViewport />
      <OfflineIndicator />
    </QueryClientProvider>
  );
}
