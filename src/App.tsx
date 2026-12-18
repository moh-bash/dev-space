import React, { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAppStore } from '@/src/stores/appStore';
import { AppShell } from '@/src/components/layout/AppShell';
import { CommandPalette } from '@/src/components/navigation/CommandPalette';
import { ToastViewport } from '@/src/components/ui/Primitives';
import { OfflineIndicator } from '@/src/components/ui/OfflineBanner';
import { MySpaceView } from '@/src/features/dashboard/MySpaceView';
import { DeveloperHubView } from '@/src/features/developer-hub/DeveloperHubView';
import { ToolsView } from '@/src/features/tools/ToolsView';
import { ApiExplorerView } from '@/src/features/api-explorer/ApiExplorerView';
import { LibraryView } from '@/src/features/library/LibraryView';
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
  const activeSection = useAppStore((s) => s.activeSection);
  const init = useAppStore((s) => s.init);

  useEffect(() => {
    void init();
  }, [init]);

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
        {activeSection === 'widget-studio' && <WidgetStudioView />}
        {activeSection === 'settings' && <SettingsView />}
      </AppShell>
      <CommandPalette />
      <ToastViewport />
      <OfflineIndicator />
    </QueryClientProvider>
  );
}
