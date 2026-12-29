import { create } from 'zustand';
import { verifyDatabaseAvailable } from '@/src/database/db';
import { DEFAULT_PREFERENCES, ensureSeededDatabase } from '@/src/database/seed';
import {
  adhanAudioRepo,
  backupRepo,
  preferencesRepo,
  searchEngineRepo,
  shortcutRepo,
  wallpaperRepo,
  widgetRepo,
  workspaceRepo,
} from '@/src/database/repositories';
import { generateId } from '@/src/lib/security';
import {
  CURATED_WALLPAPERS,
  downloadWallpaperAsDataUrl,
  getDailyWallpaper,
  getRandomWallpaper,
} from '@/src/lib/wallpapers';
import type {
  AppLanguage,
  AppSection,
  BackgroundPreset,
  CustomSearchEngineRecord,
  ShortcutCategory,
  ShortcutItem,
  StoredAudioRecord,
  StoredWallpaperRecord,
  ToastMessage,
  UserPreferences,
  WidgetInstance,
  Workspace,
} from '@/src/types';

interface AppState {
  initialized: boolean;
  initializing: boolean;
  initError: string | null;
  activeSection: AppSection;
  workspaces: Workspace[];
  activeWorkspaceId: string;
  widgets: WidgetInstance[];
  isEditingWorkspace: boolean;
  editSnapshot: WidgetInstance[] | null;
  commandPaletteOpen: boolean;
  customizeDrawerOpen: boolean;
  browserPromptOpen: boolean;
  mobileMenuOpen: boolean;
  shortcuts: ShortcutItem[];
  customSearchEngines: CustomSearchEngineRecord[];
  localWallpapers: StoredWallpaperRecord[];
  customAdhanAudio: StoredAudioRecord[];
  settingsTab: string;
  preferences: UserPreferences;
  toasts: ToastMessage[];
  activeToolsTab: string;

  init: () => Promise<void>;
  resetAndRecover: () => Promise<void>;
  setSection: (section: AppSection) => void;
  openSettingsTab: (tab: string) => void;
  setActiveToolsTab: (tab: string) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setCustomizeDrawerOpen: (open: boolean) => void;
  setBrowserPromptOpen: (open: boolean) => void;
  setMobileMenuOpen: (open: boolean) => void;

  switchWorkspace: (workspaceId: string) => Promise<void>;
  createWorkspace: (name: string, description: string, layoutMode?: Workspace['layoutMode']) => Promise<Workspace>;
  updateWorkspace: (id: string, patch: Partial<Workspace>) => Promise<void>;
  deleteWorkspace: (id: string) => Promise<void>;

  enterEditMode: () => void;
  saveEditMode: () => Promise<void>;
  cancelEditMode: () => void;
  setDraftWidgets: (widgets: WidgetInstance[]) => void;

  reloadWidgets: () => Promise<void>;
  addWidgetToActiveWorkspace: (widgetId: string, size: WidgetInstance['size'], defaultSettings: Record<string, unknown>) => Promise<void>;
  updateWidgetInstance: (id: string, patch: Partial<WidgetInstance>) => Promise<void>;
  removeWidgetInstance: (id: string) => Promise<void>;
  duplicateWidgetInstance: (id: string) => Promise<void>;
  restoreDefaultWorkspaceLayout: () => Promise<void>;

  addShortcut: (input: {
    name: string;
    url: string;
    icon?: string;
    category?: ShortcutCategory;
    openInNewTab?: boolean;
    favorite?: boolean;
  }) => Promise<ShortcutItem>;
  updateShortcut: (id: string, patch: Partial<Omit<ShortcutItem, 'id' | 'createdAt'>>) => Promise<void>;
  deleteShortcut: (id: string) => Promise<void>;
  reorderShortcuts: (ordered: ShortcutItem[]) => Promise<void>;
  resetDefaultShortcuts: () => Promise<void>;

  addCustomSearchEngine: (input: {
    name: string;
    shortLabel?: string;
    urlTemplate: string;
  }) => Promise<CustomSearchEngineRecord>;
  updateCustomSearchEngine: (
    id: string,
    patch: Partial<Pick<CustomSearchEngineRecord, 'name' | 'shortLabel' | 'urlTemplate'>>,
  ) => Promise<void>;
  deleteCustomSearchEngine: (id: string) => Promise<void>;
  setDefaultSearchEngine: (engineId: string) => Promise<void>;

  addLocalWallpaper: (input: {
    name: string;
    mimeType: string;
    dataUrl: string;
    sizeBytes: number;
  }) => Promise<StoredWallpaperRecord>;
  deleteLocalWallpaper: (id: string) => Promise<void>;
  addCustomAdhanAudio: (input: {
    name: string;
    mimeType: string;
    dataUrl: string;
    sizeBytes: number;
  }) => Promise<StoredAudioRecord>;
  deleteCustomAdhanAudio: (id: string) => Promise<void>;
  refreshAdhanAudio: () => Promise<void>;
  applyRemoteWallpaper: (url: string) => Promise<void>;
  applyLocalWallpaper: (id: string) => Promise<void>;
  applyPresetBackground: (preset: BackgroundPreset) => Promise<void>;
  shuffleFreeWallpaper: () => Promise<void>;
  setLanguage: (language: AppLanguage) => Promise<void>;

  moveWidgetOrder: (id: string, direction: 'up' | 'down') => void;
  updatePreferences: (patch: Partial<Omit<UserPreferences, 'id'>>) => Promise<void>;
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const ACTIVE_WORKSPACE_PREF_KEY = 'devspace.activeWorkspaceId';

export function applyPreferencesToDom(prefs: UserPreferences) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const lang = prefs.language === 'ar' ? 'ar' : 'en';
  root.setAttribute('lang', lang);
  root.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
  root.setAttribute('data-theme', prefs.theme);
  root.setAttribute('data-bg-preset', prefs.backgroundPreset ?? 'aurora');
  root.setAttribute('data-ui-style', prefs.uiStyle ?? 'glass');

  const hasPhotoWallpaper =
    (prefs.wallpaperMode === 'remote' && Boolean(prefs.wallpaperUrl)) ||
    (prefs.wallpaperMode === 'local' && Boolean(prefs.wallpaperId));
  root.setAttribute('data-has-wallpaper', hasPhotoWallpaper ? 'true' : 'false');

  if (prefs.theme === 'light') {
    root.classList.remove('dark');
  } else {
    root.classList.add('dark');
  }

  root.style.setProperty('--accent-primary', prefs.accentColor);
  root.style.setProperty('--card-opacity', String(prefs.cardOpacity));
  const blurVal = Math.max(0, Math.min(40, Number(prefs.uiBlur ?? 18)));
  root.style.setProperty('--ui-blur', `${blurVal}px`);

  const fontScaleMap = {
    sm: '15px',
    md: '16px',
    lg: '17px',
  };
  root.style.fontSize = fontScaleMap[prefs.uiFontScale ?? 'md'];

  const radiusMap = {
    sharp: { card: '6px', control: '4px' },
    medium: { card: '12px', control: '8px' },
    rounded: { card: '18px', control: '12px' },
  };
  const r = radiusMap[prefs.borderRadius];
  root.style.setProperty('--radius-card', r.card);
  root.style.setProperty('--radius-control', r.control);

  const spacingMap = {
    compact: '10px',
    comfortable: '16px',
    spacious: '24px',
  };
  root.style.setProperty('--grid-gap', spacingMap[prefs.widgetSpacing]);
}

export const useAppStore = create<AppState>((set, get) => ({
  initialized: false,
  initializing: false,
  initError: null,
  activeSection: 'my-space',
  workspaces: [],
  activeWorkspaceId: '',
  widgets: [],
  isEditingWorkspace: false,
  editSnapshot: null,
  commandPaletteOpen: false,
  customizeDrawerOpen: false,
  browserPromptOpen: false,
  mobileMenuOpen: false,
  shortcuts: [],
  customSearchEngines: [],
  localWallpapers: [],
  customAdhanAudio: [],
  settingsTab: 'start-page',
  preferences: DEFAULT_PREFERENCES,
  toasts: [],
  activeToolsTab: 'json',

  init: async () => {
    set({ initializing: true, initError: null });
    try {
      await verifyDatabaseAvailable();
      await ensureSeededDatabase();
      const [
        workspaces,
        rawPrefs,
        shortcuts,
        customSearchEngines,
        localWallpapers,
        customAdhanAudio,
      ] = await Promise.all([
        workspaceRepo.list(),
        preferencesRepo.get(),
        shortcutRepo.list(),
        searchEngineRepo.list(),
        wallpaperRepo.list(),
        adhanAudioRepo.list(),
      ]);

      let preferences = rawPrefs;
      const todayKey = new Date().toISOString().slice(0, 10);
      if (preferences.wallpaperDailyRotate && preferences.wallpaperDailySeed !== todayKey) {
        const daily = getDailyWallpaper(todayKey);
        preferences = await preferencesRepo.update({
          wallpaperMode: 'remote',
          wallpaperUrl: daily.url,
          wallpaperDailySeed: todayKey,
        });
      }

      applyPreferencesToDom(preferences);

      let savedWsId: string | null = null;
      try {
        savedWsId =
          typeof localStorage !== 'undefined' ? localStorage.getItem(ACTIVE_WORKSPACE_PREF_KEY) : null;
      } catch {
        savedWsId = null;
      }

      const activeWs = workspaces.find((w) => w.id === savedWsId) ?? workspaces[0];
      const activeWorkspaceId = activeWs?.id ?? '';
      const widgets = activeWorkspaceId ? await widgetRepo.listByWorkspace(activeWorkspaceId) : [];

      set({
        initialized: true,
        initializing: false,
        initError: null,
        workspaces,
        activeWorkspaceId,
        widgets,
        shortcuts,
        customSearchEngines,
        localWallpapers,
        customAdhanAudio,
        preferences,
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to open local IndexedDB storage for DevSpace.';
      set({
        initialized: false,
        initializing: false,
        initError: message,
      });
    }
  },

  resetAndRecover: async () => {
    set({ initializing: true, initError: null });
    try {
      await verifyDatabaseAvailable();
      await backupRepo.clearAllLocalData(true);
      try {
        localStorage.removeItem(ACTIVE_WORKSPACE_PREF_KEY);
      } catch {
        // Ignore storage error
      }
      await get().init();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to reset local IndexedDB storage.';
      set({ initializing: false, initError: message });
    }
  },

  setSection: (section) => set({ activeSection: section, mobileMenuOpen: false }),
  openSettingsTab: (tab) =>
    set({ activeSection: 'settings', settingsTab: tab, mobileMenuOpen: false }),
  setActiveToolsTab: (tab) => set({ activeToolsTab: tab }),
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  setCustomizeDrawerOpen: (open) => set({ customizeDrawerOpen: open }),
  setBrowserPromptOpen: (open) => set({ browserPromptOpen: open }),
  setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),

  switchWorkspace: async (workspaceId) => {
    if (get().isEditingWorkspace) {
      await get().saveEditMode();
    }
    const widgets = await widgetRepo.listByWorkspace(workspaceId);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(ACTIVE_WORKSPACE_PREF_KEY, workspaceId);
      }
    } catch {
      // Ignore storage error
    }
    set({ activeWorkspaceId: workspaceId, widgets, isEditingWorkspace: false, editSnapshot: null });
  },

  createWorkspace: async (name, description, layoutMode = 'grid') => {
    const ws = await workspaceRepo.create({ name, description, layoutMode });
    const workspaces = await workspaceRepo.list();
    set({ workspaces });
    await get().switchWorkspace(ws.id);
    get().addToast({ title: 'Workspace created', description: ws.name, variant: 'success' });
    return ws;
  },

  updateWorkspace: async (id, patch) => {
    await workspaceRepo.update(id, patch);
    const workspaces = await workspaceRepo.list();
    set({ workspaces });
  },

  deleteWorkspace: async (id) => {
    const { workspaces, activeWorkspaceId } = get();
    if (workspaces.length <= 1) {
      get().addToast({
        title: 'Cannot delete last workspace',
        description: 'At least one workspace is required.',
        variant: 'warning',
      });
      return;
    }
    if (activeWorkspaceId === id) {
      // Discard edit mode before switching so saveEditMode never writes back to the deleted workspace
      set({ isEditingWorkspace: false, editSnapshot: null });
    }
    await workspaceRepo.remove(id);
    const nextList = await workspaceRepo.list();
    set({ workspaces: nextList });
    if (activeWorkspaceId === id && nextList[0]) {
      await get().switchWorkspace(nextList[0].id);
    }
    get().addToast({ title: 'Workspace deleted', variant: 'info' });
  },

  enterEditMode: () => {
    const snapshot = get().widgets.map((w) => ({ ...w, size: { ...w.size }, settings: { ...w.settings } }));
    set({ isEditingWorkspace: true, editSnapshot: snapshot });
  },

  saveEditMode: async () => {
    const { activeWorkspaceId, widgets } = get();
    const normalized = widgets.map((w, idx) => ({ ...w, order: idx, updatedAt: Date.now() }));
    await widgetRepo.replaceWorkspaceLayout(activeWorkspaceId, normalized);
    set({ widgets: normalized, isEditingWorkspace: false, editSnapshot: null });
    get().addToast({ title: 'Workspace layout saved', variant: 'success' });
  },

  cancelEditMode: () => {
    const snapshot = get().editSnapshot;
    if (snapshot) {
      set({ widgets: snapshot, isEditingWorkspace: false, editSnapshot: null });
    } else {
      set({ isEditingWorkspace: false, editSnapshot: null });
    }
  },

  setDraftWidgets: (widgets) => {
    set({ widgets });
  },

  reloadWidgets: async () => {
    const { activeWorkspaceId } = get();
    if (!activeWorkspaceId) return;
    const widgets = await widgetRepo.listByWorkspace(activeWorkspaceId);
    set({ widgets });
  },

  addWidgetToActiveWorkspace: async (widgetId, size, defaultSettings) => {
    const { activeWorkspaceId, isEditingWorkspace, widgets } = get();
    if (!activeWorkspaceId) return;
    if (isEditingWorkspace) {
      const now = Date.now();
      const newInstance: WidgetInstance = {
        id: generateId('wi'),
        workspaceId: activeWorkspaceId,
        widgetId,
        order: widgets.length,
        size,
        hidden: false,
        locked: false,
        settings: { ...defaultSettings },
        createdAt: now,
        updatedAt: now,
      };
      set({ widgets: [...widgets, newInstance] });
    } else {
      const added = await widgetRepo.add({
        workspaceId: activeWorkspaceId,
        widgetId,
        size,
        settings: { ...defaultSettings },
      });
      set({ widgets: [...widgets, added] });
    }
    get().addToast({ title: 'Widget added to workspace', variant: 'success' });
  },

  updateWidgetInstance: async (id, patch) => {
    const { isEditingWorkspace, widgets } = get();
    const updatedList = widgets.map((w) => (w.id === id ? { ...w, ...patch, updatedAt: Date.now() } : w));
    set({ widgets: updatedList });
    if (!isEditingWorkspace) {
      await widgetRepo.update(id, patch);
    }
  },

  removeWidgetInstance: async (id) => {
    const { isEditingWorkspace, widgets } = get();
    const nextList = widgets.filter((w) => w.id !== id);
    set({ widgets: nextList });
    if (!isEditingWorkspace) {
      await widgetRepo.remove(id);
    }
    get().addToast({ title: 'Widget removed', variant: 'info' });
  },

  duplicateWidgetInstance: async (id) => {
    const { widgets, activeWorkspaceId, isEditingWorkspace } = get();
    const source = widgets.find((w) => w.id === id);
    if (!source) return;
    if (isEditingWorkspace) {
      const now = Date.now();
      const copy: WidgetInstance = {
        ...source,
        id: generateId('wi'),
        order: widgets.length,
        locked: false,
        settings: { ...source.settings },
        createdAt: now,
        updatedAt: now,
      };
      set({ widgets: [...widgets, copy] });
    } else {
      const copy = await widgetRepo.add({
        workspaceId: activeWorkspaceId,
        widgetId: source.widgetId,
        size: { ...source.size },
        settings: { ...source.settings },
        title: source.title,
      });
      set({ widgets: [...widgets, copy] });
    }
    get().addToast({ title: 'Widget duplicated', variant: 'success' });
  },

  restoreDefaultWorkspaceLayout: async () => {
    const { activeWorkspaceId } = get();
    if (!activeWorkspaceId) return;
    const restored = await widgetRepo.restoreDefaultForWorkspace(activeWorkspaceId);
    set({ widgets: restored, isEditingWorkspace: false, editSnapshot: null });
    get().addToast({ title: 'Default layout restored', variant: 'success' });
  },

  moveWidgetOrder: (id, direction) => {
    const { widgets } = get();
    const visible = widgets.filter((w) => !w.hidden);
    const hidden = widgets.filter((w) => w.hidden);
    const idx = visible.findIndex((w) => w.id === id);
    if (idx === -1) return;
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= visible.length) return;
    const nextVisible = [...visible];
    const [moved] = nextVisible.splice(idx, 1);
    nextVisible.splice(targetIdx, 0, moved);
    const normalized = [...nextVisible, ...hidden].map((item, order) => ({ ...item, order }));
    set({ widgets: normalized });
  },

  addShortcut: async (input) => {
    const item = await shortcutRepo.create(input);
    const shortcuts = await shortcutRepo.list();
    set({ shortcuts });
    get().addToast({ title: 'Shortcut added', description: item.name, variant: 'success' });
    return item;
  },

  updateShortcut: async (id, patch) => {
    await shortcutRepo.update(id, patch);
    const shortcuts = await shortcutRepo.list();
    set({ shortcuts });
  },

  deleteShortcut: async (id) => {
    await shortcutRepo.remove(id);
    const shortcuts = await shortcutRepo.list();
    set({ shortcuts });
    get().addToast({ title: 'Shortcut removed', variant: 'info' });
  },

  reorderShortcuts: async (ordered) => {
    set({ shortcuts: ordered });
    const normalized = await shortcutRepo.reorder(ordered);
    set({ shortcuts: normalized });
  },

  resetDefaultShortcuts: async () => {
    const defaults = await shortcutRepo.resetDefaults();
    set({ shortcuts: defaults });
    get().addToast({ title: 'Default shortcuts restored', variant: 'success' });
  },

  addCustomSearchEngine: async (input) => {
    const record = await searchEngineRepo.create(input);
    const customSearchEngines = await searchEngineRepo.list();
    set({ customSearchEngines });
    get().addToast({ title: 'Search engine added', description: record.name, variant: 'success' });
    return record;
  },

  updateCustomSearchEngine: async (id, patch) => {
    await searchEngineRepo.update(id, patch);
    const customSearchEngines = await searchEngineRepo.list();
    set({ customSearchEngines });
    get().addToast({ title: 'Search engine updated', variant: 'success' });
  },

  deleteCustomSearchEngine: async (id) => {
    await searchEngineRepo.remove(id);
    const customSearchEngines = await searchEngineRepo.list();
    const { preferences } = get();
    set({ customSearchEngines });
    if (preferences.defaultSearchEngineId === id) {
      await get().updatePreferences({ defaultSearchEngineId: 'google' });
    }
    get().addToast({ title: 'Search engine removed', variant: 'info' });
  },

  setDefaultSearchEngine: async (engineId) => {
    await get().updatePreferences({ defaultSearchEngineId: engineId });
  },

  addLocalWallpaper: async (input) => {
    const record = await wallpaperRepo.add(input);
    const localWallpapers = await wallpaperRepo.list();
    set({ localWallpapers });
    await get().updatePreferences({
      wallpaperMode: 'local',
      wallpaperId: record.id,
      wallpaperDailyRotate: false,
    });
    const isAr = get().preferences.language === 'ar';
    get().addToast({
      title: isAr ? 'تم حفظ الخلفية محلياً' : 'Wallpaper saved locally',
      description: record.name,
      variant: 'success',
    });
    return record;
  },

  deleteLocalWallpaper: async (id) => {
    await wallpaperRepo.remove(id);
    const localWallpapers = await wallpaperRepo.list();
    const { preferences } = get();
    set({ localWallpapers });
    if (preferences.wallpaperMode === 'local' && preferences.wallpaperId === id) {
      await get().updatePreferences({
        wallpaperMode: 'preset',
        wallpaperId: '',
      });
    }
  },

  addCustomAdhanAudio: async (input) => {
    const record = await adhanAudioRepo.add(input);
    const customAdhanAudio = await adhanAudioRepo.list();
    set({ customAdhanAudio });
    await get().updatePreferences({
      adhanVoice: 'custom',
      adhanCustomAudioId: record.id,
      adhanEnabled: true,
    });
    const isAr = get().preferences.language === 'ar';
    get().addToast({
      title: isAr ? 'تم حفظ صوت الأذان محلياً' : 'Custom Adhan audio saved',
      description: record.name,
      variant: 'success',
    });
    return record;
  },

  deleteCustomAdhanAudio: async (id) => {
    await adhanAudioRepo.remove(id);
    const customAdhanAudio = await adhanAudioRepo.list();
    const { preferences } = get();
    set({ customAdhanAudio });
    if (preferences.adhanVoice === 'custom' && preferences.adhanCustomAudioId === id) {
      await get().updatePreferences({
        adhanVoice: 'makkah',
        adhanCustomAudioId: '',
      });
    }
  },

  refreshAdhanAudio: async () => {
    const customAdhanAudio = await adhanAudioRepo.list();
    set({ customAdhanAudio });
  },

  applyRemoteWallpaper: async (url) => {
    const isAr = get().preferences.language === 'ar';
    const existing = await wallpaperRepo.findBySourceUrl(url);
    if (existing) {
      await get().updatePreferences({
        wallpaperMode: 'local',
        wallpaperId: existing.id,
        wallpaperUrl: url,
      });
      get().addToast({
        title: isAr ? 'تم تحميل الخلفية من جهازك فوراً' : 'Loaded wallpaper from local cache',
        description: existing.name,
        variant: 'info',
      });
      return;
    }

    // Apply immediately so user gets instant feedback
    await get().updatePreferences({
      wallpaperMode: 'remote',
      wallpaperUrl: url,
      wallpaperId: '',
    });

    // Download & cache locally in background for instant offline startup next time
    const downloaded = await downloadWallpaperAsDataUrl(url);
    if (downloaded && get().preferences.wallpaperUrl === url) {
      const curated = CURATED_WALLPAPERS.find((w) => w.url === url);
      const recordName = curated ? (isAr ? curated.titleAr : curated.titleEn) : 'Cached Wallpaper';
      const saved = await wallpaperRepo.add({
        name: recordName,
        mimeType: downloaded.mimeType,
        dataUrl: downloaded.dataUrl,
        sizeBytes: downloaded.sizeBytes,
        sourceUrl: url,
      });
      const localWallpapers = await wallpaperRepo.list();
      set({ localWallpapers });
      await get().updatePreferences({
        wallpaperMode: 'local',
        wallpaperId: saved.id,
        wallpaperUrl: url,
      });
      get().addToast({
        title: isAr ? 'تم حفظ الخلفية محلياً للتحميل السريع' : 'Wallpaper cached locally',
        description: recordName,
        variant: 'success',
      });
    }
  },

  applyLocalWallpaper: async (id) => {
    await get().updatePreferences({
      wallpaperMode: 'local',
      wallpaperId: id,
      wallpaperDailyRotate: false,
    });
  },

  applyPresetBackground: async (preset) => {
    await get().updatePreferences({
      backgroundPreset: preset,
      wallpaperMode: 'preset',
      wallpaperDailyRotate: false,
    });
  },

  shuffleFreeWallpaper: async () => {
    const current = get().preferences.wallpaperUrl;
    const next = getRandomWallpaper(current);
    const isAr = get().preferences.language === 'ar';
    get().addToast({
      title: isAr ? `تم تغيير الخلفية: ${next.titleAr}` : `Wallpaper: ${next.titleEn}`,
      description: `${next.credit} · ${next.source}`,
      variant: 'info',
    });
    await get().applyRemoteWallpaper(next.url);
  },

  setLanguage: async (language) => {
    await get().updatePreferences({ language });
  },

  updatePreferences: async (patch) => {
    const next = await preferencesRepo.update(patch);
    applyPreferencesToDom(next);
    set({ preferences: next });
  },

  addToast: (toast) => {
    const id = generateId('toast');
    set((state) => ({ toasts: [...state.toasts.slice(-3), { ...toast, id }] }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 3600);
  },

  dismissToast: (id) => {
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
  },
}));
