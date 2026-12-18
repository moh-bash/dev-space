import React from 'react';
import {
  Bookmark,
  Compass,
  Grid,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Search,
  Settings,
  Terminal,
  Wrench,
  X,
} from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useAppStore } from '@/src/stores/appStore';
import { PWAInstallButton } from '@/src/components/ui/PWAInstallButton';
import { Button } from '@/src/components/ui/Primitives';
import type { AppSection } from '@/src/types';

const NAV_ITEMS: Array<{
  id: AppSection;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'my-space', label: 'My Space', Icon: LayoutDashboard },
  { id: 'developer-hub', label: 'Developer Hub', Icon: Compass },
  { id: 'tools', label: 'Tools', Icon: Wrench },
  { id: 'api-explorer', label: 'API Explorer', Icon: Terminal },
  { id: 'library', label: 'Library', Icon: Bookmark },
  { id: 'widget-studio', label: 'Widget Studio', Icon: Grid },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeSection,
    setSection,
    preferences,
    updatePreferences,
    workspaces,
    activeWorkspaceId,
    setCommandPaletteOpen,
    mobileMenuOpen,
    setMobileMenuOpen,
  } = useAppStore();

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  const collapsed = preferences.sidebarCollapsed;
  const activeWs = workspaces.find((w) => w.id === activeWorkspaceId);
  const currentNav = NAV_ITEMS.find((n) => n.id === activeSection);

  const renderNavList = (compact: boolean) => (
    <nav aria-label="Primary navigation" className="flex-1 space-y-1 px-2.5 py-3">
      {NAV_ITEMS.map(({ id, label, Icon }) => {
        const active = activeSection === id;
        return (
          <button
            key={id}
            type="button"
            title={compact ? label : undefined}
            aria-current={active ? 'page' : undefined}
            onClick={() => setSection(id)}
            className={`flex w-full items-center gap-3 rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium whitespace-nowrap cursor-pointer transition-colors ${
              active
                ? 'bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
            } ${compact ? 'justify-center px-2' : ''}`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {!compact && <span>{label}</span>}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-secondary)] transition-[width] duration-150 ${
          collapsed ? 'w-[68px]' : 'w-[240px]'
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-[var(--border-subtle)] px-4">
          {!collapsed && (
            <button
              type="button"
              onClick={() => setSection('my-space')}
              className="flex items-center gap-2.5 font-display text-base font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <img src="/icon.svg" alt="" className="h-6 w-6 rounded" />
              <span>DevSpace</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void updatePreferences({ sidebarCollapsed: !collapsed })}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`rounded-[var(--radius-control)] p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] cursor-pointer ${
              collapsed ? 'mx-auto' : ''
            }`}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        {renderNavList(collapsed)}

        {!collapsed && (
          <div className="border-t border-[var(--border-subtle)] p-3 text-xs text-[var(--text-muted)]">
            <p className="truncate font-medium text-[var(--text-secondary)]">
              Workspace: {activeWs?.name ?? 'Default'}
            </p>
            <p className="mt-0.5">Local-first IndexedDB</p>
          </div>
        )}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col border-r border-[var(--border-default)] bg-[var(--bg-secondary)]">
            <div className="flex h-14 items-center justify-between border-b border-[var(--border-subtle)] px-4">
              <div className="flex items-center gap-2 font-display text-base font-bold">
                <img src="/icon.svg" alt="" className="h-6 w-6 rounded" />
                <span>DevSpace</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 text-[var(--text-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderNavList(false)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-main)]/95 px-4 sm:px-6 backdrop-blur-sm">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-[var(--radius-control)] p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] md:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm whitespace-nowrap truncate">
              <span className="font-display font-semibold text-[var(--text-secondary)] hidden sm:inline">
                DevSpace
              </span>
              <span className="text-[var(--text-muted)] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-display font-semibold text-[var(--text-primary)]">
                {currentNav?.label ?? 'Workspace'}
              </span>
              {activeSection === 'my-space' && activeWs && (
                <>
                  <span className="text-[var(--text-muted)] hidden md:inline" aria-hidden="true">
                    /
                  </span>
                  <span className="text-[var(--text-secondary)] hidden md:inline">{activeWs.name}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              className="flex h-8 items-center gap-2 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 text-xs text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/50 hover:text-[var(--text-primary)] cursor-pointer transition-colors"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search or jump...</span>
              <kbd className="hidden sm:inline font-mono text-[10px] text-[var(--text-muted)]">
                Ctrl+K
              </kbd>
            </button>
            <PWAInstallButton compact />
          </div>
        </header>

        {/* PWA Update Available Banner */}
        {needRefresh && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--accent-primary)]/30 bg-[var(--accent-primary)]/10 px-4 py-2 text-xs">
            <span className="text-[var(--text-primary)]">
              A new version of DevSpace is ready offline.
            </span>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="primary" onClick={() => void updateServiceWorker(true)}>
                <RefreshCw className="h-3 w-3" />
                Update Now
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setNeedRefresh(false)}>
                Dismiss
              </Button>
            </div>
          </div>
        )}

        <main className="flex-1 px-4 py-5 sm:px-6 pb-20 md:pb-8">
          <div className="mx-auto max-w-[1600px]">{children}</div>
        </main>

        {/* Mobile Bottom Navigation */}
        <nav
          aria-label="Mobile quick navigation"
          className="fixed bottom-0 left-0 right-0 z-30 flex h-14 items-center justify-around border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/95 backdrop-blur-sm md:hidden"
        >
          {NAV_ITEMS.slice(0, 4).map(({ id, label, Icon }) => {
            const active = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setSection(id)}
                className={`flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 px-2 py-1 text-[10px] font-medium cursor-pointer ${
                  active ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="truncate max-w-[60px]">{label.split(' ')[0]}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open more navigation sections"
            className={`flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 px-2 py-1 text-[10px] font-medium cursor-pointer ${
              ['library', 'widget-studio', 'settings'].includes(activeSection)
                ? 'text-[var(--accent-primary)]'
                : 'text-[var(--text-muted)]'
            }`}
          >
            <Menu className="h-4 w-4" />
            <span>More</span>
          </button>
        </nav>
      </div>
    </div>
  );
};
