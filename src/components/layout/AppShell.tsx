import React from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  Compass,
  Grid,
  Home,
  Languages,
  Moon,
  RefreshCw,
  Search,
  Settings,
  Shuffle,
  SlidersHorizontal,
  Sun,
  Terminal,
  Wrench,
} from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useAppStore } from '@/src/stores/appStore';
import { IconResolver } from '@/src/components/ui/IconResolver';
import { Button } from '@/src/components/ui/Primitives';
import { WallpaperBackdrop } from './WallpaperBackdrop';
import { t } from '@/src/lib/i18n';
import type { AppSection } from '@/src/types';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeSection,
    setSection,
    preferences,
    updatePreferences,
    setLanguage,
    shuffleFreeWallpaper,
    workspaces,
    activeWorkspaceId,
    switchWorkspace,
    setCommandPaletteOpen,
    setCustomizeDrawerOpen,
  } = useAppStore();

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  const lang = preferences.language ?? 'en';
  const copy = t(lang);
  const isAr = lang === 'ar';
  const isLight = preferences.theme === 'light';
  const isStartPage = activeSection === 'my-space';
  const activeWs = workspaces.find((w) => w.id === activeWorkspaceId);

  const dockItems: Array<{
    id: AppSection;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'my-space', label: copy.navStart, Icon: Home },
    { id: 'developer-hub', label: copy.navHub, Icon: Compass },
    { id: 'tools', label: copy.navTools, Icon: Wrench },
    { id: 'api-explorer', label: copy.navApi, Icon: Terminal },
    { id: 'library', label: copy.navLibrary, Icon: Bookmark },
    { id: 'widget-studio', label: copy.navStudio, Icon: Grid },
  ];

  const handleThemeToggle = () => {
    void updatePreferences({ theme: isLight ? 'dark-premium' : 'light' });
  };

  const handleLanguageToggle = () => {
    void setLanguage(isAr ? 'en' : 'ar');
  };

  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  return (
    <div className="relative flex min-h-screen flex-col text-[var(--text-primary)]">
      {/* Full-bleed Wallpaper / Atmospheric Backdrop */}
      <WallpaperBackdrop />

      {/* Subtle Floating Corner Controls (NO top navbar bar) */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between p-3.5 sm:p-4">
        {/* Top Start: Workspace Pill (on Start Page) or Back to Start (on sub-views) */}
        <div className="pointer-events-auto flex items-center gap-2">
          {isStartPage ? (
            activeWs && (
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild>
                  <button
                    type="button"
                    aria-label={`${copy.workspaceLabel}: ${activeWs.name}`}
                    className="ds-glass inline-flex h-9 items-center gap-2 rounded-full px-3 text-xs font-medium text-[var(--text-primary)] opacity-85 hover:opacity-100 cursor-pointer transition-all shadow-sm"
                  >
                    <img src="/icon.svg" alt="" className="h-4 w-4 rounded-[4px]" />
                    <span className="max-w-[110px] truncate">{activeWs.name}</span>
                    <ChevronDown className="h-3 w-3 opacity-70" />
                  </button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content
                    align="start"
                    sideOffset={8}
                    className="z-50 min-w-[196px] rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)]/95 p-1.5 backdrop-blur-xl shadow-2xl"
                  >
                    <DropdownMenu.Label className="px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)]">
                      {copy.workspacesTitle}
                    </DropdownMenu.Label>
                    {workspaces.map((ws) => {
                      const active = ws.id === activeWorkspaceId;
                      return (
                        <DropdownMenu.Item
                          key={ws.id}
                          onSelect={() => void switchWorkspace(ws.id)}
                          className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs outline-none ${
                            active
                              ? 'bg-[var(--accent-primary)]/15 text-[var(--text-primary)] font-medium'
                              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <IconResolver name={ws.icon} className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">{ws.name}</span>
                          </span>
                          {active && <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" />}
                        </DropdownMenu.Item>
                      );
                    })}
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            )
          ) : (
            <button
              type="button"
              onClick={() => setSection('my-space')}
              className="ds-glass inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-xs font-medium text-[var(--text-primary)] hover:opacity-100 cursor-pointer transition-all shadow-sm"
            >
              <BackIcon className="h-3.5 w-3.5" />
              <span>{copy.backToStart}</span>
            </button>
          )}
        </div>

        {/* Top End: Ultra-minimal Translucent Action Icons */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            title={copy.commandPalette}
            aria-label="Open command palette"
            className="ds-glass flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-primary)] opacity-80 hover:opacity-100 cursor-pointer transition-all shadow-sm"
          >
            <Search className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => void shuffleFreeWallpaper()}
            title={copy.shuffleWallpaper}
            aria-label={copy.shuffleWallpaper}
            className="ds-glass flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-primary)] opacity-80 hover:opacity-100 cursor-pointer transition-all shadow-sm"
          >
            <Shuffle className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={handleLanguageToggle}
            title={copy.switchLanguage}
            aria-label={copy.switchLanguage}
            className="ds-glass flex h-9 min-w-[36px] items-center justify-center gap-1 rounded-full px-2.5 text-xs font-semibold text-[var(--text-primary)] opacity-80 hover:opacity-100 cursor-pointer transition-all shadow-sm"
          >
            <Languages className="h-3.5 w-3.5" />
            <span>{isAr ? 'EN' : 'ع'}</span>
          </button>

          <button
            type="button"
            onClick={handleThemeToggle}
            title={isLight ? copy.switchThemeDark : copy.switchThemeLight}
            aria-label={isLight ? copy.switchThemeDark : copy.switchThemeLight}
            className="ds-glass flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-primary)] opacity-80 hover:opacity-100 cursor-pointer transition-all shadow-sm"
          >
            {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setCustomizeDrawerOpen(true)}
            title={copy.customize}
            aria-label="Customize start page"
            className="ds-glass flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[var(--text-primary)] opacity-90 hover:opacity-100 cursor-pointer transition-all shadow-sm"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            <span className="hidden sm:inline">{copy.customize}</span>
          </button>
        </div>
      </div>

      {/* PWA Update Available Toast Bar */}
      {needRefresh && (
        <div className="fixed inset-x-0 top-16 z-40 mx-auto flex w-fit max-w-[calc(100%-2rem)] flex-wrap items-center justify-center gap-3 rounded-2xl border border-[var(--accent-primary)]/40 bg-[var(--bg-surface)]/95 px-4 py-2 text-xs backdrop-blur-xl shadow-xl">
          <span className="text-[var(--text-primary)]">
            {isAr
              ? 'يتوفر تحديث جديد لـ DevSpace جاهز للعمل دون إنترنت.'
              : 'A new version of DevSpace is ready offline.'}
          </span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="primary" onClick={() => void updateServiceWorker(true)}>
              <RefreshCw className="h-3 w-3" />
              {isAr ? 'تحديث الآن' : 'Update Now'}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setNeedRefresh(false)}>
              {copy.dismiss}
            </Button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main
        className={`relative z-10 flex-1 px-4 sm:px-6 pb-24 ${
          isStartPage ? 'pt-14 sm:pt-16' : 'pt-16 sm:pt-20'
        }`}
      >
        <div className="mx-auto max-w-[1440px] ds-fade-in">{children}</div>
      </main>

      {/* Bottom Floating Glass Dock (Browser Start Page Dock) */}
      <nav
        aria-label="Start page dock"
        className="fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-2xl ds-glass p-1.5 shadow-[0_14px_40px_-10px_rgba(0,0,0,0.55)]"
      >
        {dockItems.map(({ id, label, Icon }) => {
          const active = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              title={label}
              aria-label={label}
              aria-current={active ? 'page' : undefined}
              onClick={() => setSection(id)}
              className={`group relative flex h-10 items-center justify-center gap-1.5 rounded-xl px-2.5 sm:px-3 text-xs font-medium cursor-pointer transition-all ${
                active
                  ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                  : 'text-[var(--text-primary)]/80 hover:bg-white/10 hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="hidden md:inline whitespace-nowrap">{label}</span>
            </button>
          );
        })}

        <span className="mx-0.5 h-5 w-px bg-[var(--border-default)]/60" aria-hidden="true" />

        <button
          type="button"
          title={copy.navSettings}
          aria-label="Settings"
          aria-current={activeSection === 'settings' ? 'page' : undefined}
          onClick={() => setSection('settings')}
          className={`flex h-10 w-10 items-center justify-center rounded-xl cursor-pointer transition-all ${
            activeSection === 'settings'
              ? 'bg-[var(--accent-primary)] text-white shadow-sm'
              : 'text-[var(--text-primary)]/80 hover:bg-white/10 hover:text-[var(--text-primary)]'
          }`}
        >
          <Settings className="h-4 w-4" />
        </button>
      </nav>
    </div>
  );
};
