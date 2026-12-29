import React, { useMemo, useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import * as Switch from '@radix-ui/react-switch';
import {
  ArrowDown,
  ArrowUp,
  RotateCcw,
  Settings2,
  X,
} from 'lucide-react';
import { useAppStore } from '@/src/stores/appStore';
import { DEFAULT_HOMEPAGE_SECTIONS } from '@/src/database/seed';
import { getAllSearchEngines, type CustomSearchEngine } from '@/src/lib/searchEngines';
import { CustomEnginesModal } from '@/src/components/search/CustomEnginesModal';
import { WallpaperPicker } from '@/src/components/wallpaper/WallpaperPicker';
import { Button, Input } from '@/src/components/ui/Primitives';
import { UI_STYLE_OPTIONS } from '@/src/lib/uiStyles';
import { t } from '@/src/lib/i18n';
import type { HomepageSectionConfig, HomepageSectionId, ThemeId } from '@/src/types';

const THEMES: Array<{ id: ThemeId; nameEn: string; nameAr: string; swatch: string }> = [
  { id: 'dark-premium', nameEn: 'Dark Premium', nameAr: 'داكن فاخر', swatch: '#080B12' },
  { id: 'midnight-blue', nameEn: 'Midnight Blue', nameAr: 'أزرق ليلي', swatch: '#060913' },
  { id: 'graphite', nameEn: 'Graphite', nameAr: 'جرافيت', swatch: '#0C0D10' },
  { id: 'light', nameEn: 'Light', nameAr: 'فاتح', swatch: '#F8FAFC' },
];

const ACCENTS = [
  { name: 'Blue', value: '#3B82F6' },
  { name: 'Cyan', value: '#06B6D4' },
  { name: 'Violet', value: '#8B5CF6' },
  { name: 'Emerald', value: '#10B981' },
  { name: 'Amber', value: '#F59E0B' },
];

function ToggleRow({
  label,
  checked,
  onCheckedChange,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span className="text-xs text-[var(--text-primary)]">{label}</span>
      <Switch.Root
        checked={checked}
        onCheckedChange={onCheckedChange}
        dir="ltr"
        className={`relative h-5 w-9 shrink-0 rounded-full border border-[var(--border-default)] transition-colors cursor-pointer ${
          checked ? 'bg-[var(--accent-primary)] border-transparent' : 'bg-[var(--bg-secondary)]'
        }`}
      >
        <Switch.Thumb
          className={`block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-[18px]' : 'translate-x-[3px]'
          }`}
        />
      </Switch.Root>
    </div>
  );
}

export const CustomizeDrawer: React.FC = () => {
  const open = useAppStore((s) => s.customizeDrawerOpen);
  const setOpen = useAppStore((s) => s.setCustomizeDrawerOpen);
  const preferences = useAppStore((s) => s.preferences);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const customSearchEngineRecords = useAppStore((s) => s.customSearchEngines);

  const [manageEnginesOpen, setManageEnginesOpen] = useState(false);

  const lang = preferences.language ?? 'en';
  const copy = t(lang);
  const isAr = lang === 'ar';

  const customEngines: CustomSearchEngine[] = useMemo(
    () => customSearchEngineRecords.map((r) => ({ ...r, isCustom: true as const })),
    [customSearchEngineRecords],
  );
  const allEngines = useMemo(() => getAllSearchEngines(customEngines), [customEngines]);

  const sectionLabels: Partial<Record<HomepageSectionId, { title: string; desc: string }>> = {
    hero: { title: copy.secHeroTitle, desc: copy.secHeroDesc },
    search: { title: copy.secSearchTitle, desc: copy.secSearchDesc },
    dhikr: { title: copy.secDhikrTitle, desc: copy.secDhikrDesc },
    prayer: { title: copy.secPrayerTitle, desc: copy.secPrayerDesc },
    'quick-access': { title: copy.secQuickAccessTitle, desc: copy.secQuickAccessDesc },
    'quick-tools': { title: copy.secQuickToolsTitle, desc: copy.secQuickToolsDesc },
    widgets: { title: copy.secWidgetsTitle, desc: copy.secWidgetsDesc },
  };

  const sections: HomepageSectionConfig[] = (
    preferences.homepageSections && preferences.homepageSections.length > 0
      ? preferences.homepageSections
      : DEFAULT_HOMEPAGE_SECTIONS
  ).filter((s) => Boolean(sectionLabels[s.id]));

  const updateSectionList = (next: HomepageSectionConfig[]) => {
    void updatePreferences({ homepageSections: next });
  };

  const toggleSection = (id: HomepageSectionId, enabled: boolean) => {
    updateSectionList(sections.map((s) => (s.id === id ? { ...s, enabled } : s)));
  };

  const moveSection = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    updateSectionList(next);
  };

  return (
    <>
      <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px]" />
          <DialogPrimitive.Content
            className={`fixed top-0 bottom-0 z-50 flex w-full max-w-sm flex-col bg-[var(--bg-surface)]/95 backdrop-blur-xl shadow-2xl focus:outline-none ${
              isAr
                ? 'left-0 border-r border-[var(--border-default)]'
                : 'right-0 border-l border-[var(--border-default)]'
            }`}
          >
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-5">
              <div>
                <DialogPrimitive.Title className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  {copy.customizeTitle}
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="text-[11px] text-[var(--text-muted)]">
                  {copy.customizeDesc}
                </DialogPrimitive.Description>
              </div>
              <DialogPrimitive.Close
                aria-label={copy.closeDrawer}
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </DialogPrimitive.Close>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6">
              {/* Language Switcher */}
              <div className="space-y-2">
                <h3 className="font-display text-xs font-semibold text-[var(--text-secondary)]">
                  {copy.sectionLanguage}
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => void setLanguage('en')}
                    className={`rounded-xl border px-3 py-2 text-xs font-medium cursor-pointer transition-colors ${
                      lang === 'en'
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 text-[var(--text-primary)]'
                        : 'border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    English (LTR)
                  </button>
                  <button
                    type="button"
                    onClick={() => void setLanguage('ar')}
                    className={`rounded-xl border px-3 py-2 text-xs font-medium cursor-pointer transition-colors ${
                      lang === 'ar'
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 text-[var(--text-primary)]'
                        : 'border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    العربية (RTL)
                  </button>
                </div>
              </div>

              {/* Wallpaper & Background (Presets + Free Gallery + Local Upload) */}
              <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
                <h3 className="font-display text-xs font-semibold text-[var(--text-secondary)]">
                  {copy.sectionBackground}
                </h3>
                <WallpaperPicker />
              </div>

              {/* Greeting & Clock */}
              <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
                <h3 className="font-display text-xs font-semibold text-[var(--text-secondary)]">
                  {copy.sectionGreetingClock}
                </h3>
                <label className="block text-xs">
                  <span className="text-[var(--text-muted)]">{copy.displayNameLabel}</span>
                  <Input
                    value={preferences.displayName ?? ''}
                    onChange={(e) => void updatePreferences({ displayName: e.target.value })}
                    placeholder={copy.displayNamePlaceholder}
                    className="mt-1 h-8 text-xs"
                  />
                </label>
                <ToggleRow
                  label={copy.use24hClock}
                  checked={preferences.clockFormat24h ?? false}
                  onCheckedChange={(checked) => void updatePreferences({ clockFormat24h: checked })}
                />
                <ToggleRow
                  label={copy.showSeconds}
                  checked={preferences.showClockSeconds ?? false}
                  onCheckedChange={(checked) =>
                    void updatePreferences({ showClockSeconds: checked })
                  }
                />
              </div>

              {/* Theme & Accent */}
              <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
                <h3 className="font-display text-xs font-semibold text-[var(--text-secondary)]">
                  {copy.sectionThemeAccent}
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {THEMES.map((th) => (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => void updatePreferences({ theme: th.id })}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs cursor-pointer transition-colors ${
                        preferences.theme === th.id
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 text-[var(--text-primary)] font-medium'
                          : 'border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded border border-[var(--border-default)]"
                        style={{ backgroundColor: th.swatch }}
                      />
                      <span className="truncate">{isAr ? th.nameAr : th.nameEn}</span>
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  {ACCENTS.map((a) => (
                    <button
                      key={a.value}
                      type="button"
                      title={a.name}
                      aria-label={`Accent color ${a.name}`}
                      onClick={() => void updatePreferences({ accentColor: a.value })}
                      className={`flex h-7 w-7 items-center justify-center rounded-full border-2 cursor-pointer transition-transform ${
                        preferences.accentColor === a.value
                          ? 'scale-110 border-[var(--text-primary)]'
                          : 'border-transparent hover:scale-105'
                      }`}
                      style={{ backgroundColor: a.value }}
                    />
                  ))}
                </div>
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span>{copy.uiSurfaceTitle}</span>
                    <span className="font-mono uppercase">{preferences.uiStyle ?? 'glass'}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {UI_STYLE_OPTIONS.map((style) => {
                      const active = (preferences.uiStyle ?? 'glass') === style.id;
                      return (
                        <button
                          key={style.id}
                          type="button"
                          onClick={() => void updatePreferences({ uiStyle: style.id })}
                          className={`rounded-lg border px-1.5 py-1.5 text-[10px] font-medium cursor-pointer transition-colors ${
                            active
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--text-primary)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {isAr ? style.nameAr : style.nameEn}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Search Defaults */}
              <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
                <h3 className="font-display text-xs font-semibold text-[var(--text-secondary)]">
                  {copy.sectionSearch}
                </h3>
                <label className="block text-xs">
                  <span className="text-[var(--text-muted)]">{copy.defaultEngineLabel}</span>
                  <select
                    value={preferences.defaultSearchEngineId ?? 'google'}
                    onChange={(e) =>
                      void updatePreferences({ defaultSearchEngineId: e.target.value })
                    }
                    className="mt-1 h-8 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs text-[var(--text-primary)]"
                  >
                    {allEngines.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name}
                      </option>
                    ))}
                  </select>
                </label>
                <ToggleRow
                  label={copy.openSearchNewTab}
                  checked={preferences.searchOpenInNewTab ?? false}
                  onCheckedChange={(checked) =>
                    void updatePreferences({ searchOpenInNewTab: checked })
                  }
                />
                <Button
                  size="sm"
                  variant="secondary"
                  className="w-full"
                  onClick={() => setManageEnginesOpen(true)}
                >
                  <Settings2 className="h-3.5 w-3.5" />
                  {copy.manageCustomEngines}
                </Button>
              </div>

              {/* Quick Access Defaults */}
              <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
                <h3 className="font-display text-xs font-semibold text-[var(--text-secondary)]">
                  {copy.sectionQuickAccess}
                </h3>
                <label className="block text-xs">
                  <span className="text-[var(--text-muted)]">
                    {copy.visibleShortcutsLabel(preferences.visibleShortcutsLimit ?? 12)}
                  </span>
                  <select
                    value={preferences.visibleShortcutsLimit ?? 12}
                    onChange={(e) =>
                      void updatePreferences({ visibleShortcutsLimit: Number(e.target.value) })
                    }
                    className="mt-1 h-8 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs text-[var(--text-primary)]"
                  >
                    {[6, 12, 18, 24, 36].map((count) => (
                      <option key={count} value={count}>
                        {count}
                      </option>
                    ))}
                  </select>
                </label>
                <ToggleRow
                  label={copy.openShortcutNewTab}
                  checked={preferences.shortcutOpenInNewTab ?? true}
                  onCheckedChange={(checked) =>
                    void updatePreferences({ shortcutOpenInNewTab: checked })
                  }
                />
              </div>

              {/* Homepage Sections Order & Visibility */}
              <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xs font-semibold text-[var(--text-secondary)]">
                    {copy.sectionHomepage}
                  </h3>
                  <button
                    type="button"
                    onClick={() => updateSectionList(DEFAULT_HOMEPAGE_SECTIONS.map((s) => ({ ...s })))}
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    {copy.resetOrder}
                  </button>
                </div>
                <div className="space-y-1.5">
                  {sections.map((section, idx) => {
                    const meta = sectionLabels[section.id];
                    if (!meta) return null;
                    return (
                      <div
                        key={section.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2.5 py-2"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                            {meta.title}
                          </p>
                          <p className="truncate text-[10px] text-[var(--text-muted)]">
                            {meta.desc}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            aria-label={`Move ${meta.title} up`}
                            onClick={() => moveSection(idx, -1)}
                            className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === sections.length - 1}
                            aria-label={`Move ${meta.title} down`}
                            onClick={() => moveSection(idx, 1)}
                            className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <Switch.Root
                            dir="ltr"
                            aria-label={`Toggle ${meta.title}`}
                            checked={section.enabled}
                            onCheckedChange={(checked) => toggleSection(section.id, checked)}
                            className={`relative ms-1 h-4.5 w-8 shrink-0 rounded-full border border-[var(--border-default)] transition-colors cursor-pointer ${
                              section.enabled
                                ? 'bg-[var(--accent-primary)] border-transparent'
                                : 'bg-[var(--bg-card)]'
                            }`}
                          >
                            <Switch.Thumb
                              className={`block h-3 w-3 rounded-full bg-white shadow transition-transform ${
                                section.enabled ? 'translate-x-[15px]' : 'translate-x-[2px]'
                              }`}
                            />
                          </Switch.Root>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <CustomEnginesModal open={manageEnginesOpen} onOpenChange={setManageEnginesOpen} />
    </>
  );
};
