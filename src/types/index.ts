import type React from 'react';

export type AppSection =
  | 'my-space'
  | 'developer-hub'
  | 'tools'
  | 'api-explorer'
  | 'library'
  | 'activity-watch'
  | 'widget-studio'
  | 'settings';

export type ThemeId = 'dark-premium' | 'midnight-blue' | 'graphite' | 'light';

export type UiSurfaceStyle =
  | 'glass'
  | 'blur'
  | 'paper'
  | 'neumorphic'
  | 'candy'
  | 'flat'
  | 'brutal'
  | 'minimal';

export type UiFontScale = 'sm' | 'md' | 'lg';

export type QuranPlayMode = 'surah' | 'page' | 'juz';

export type WorkspaceLayoutMode = 'grid' | 'column' | 'section';

export type WidgetCategory =
  | 'productivity'
  | 'developer'
  | 'news'
  | 'information'
  | 'resources'
  | 'tools'
  | 'design'
  | 'personal';

export interface WidgetSize {
  w: 1 | 2;
  h: 1 | 2;
}

export interface Workspace {
  id: string;
  name: string;
  description: string;
  icon: string;
  layoutMode: WorkspaceLayoutMode;
  createdAt: number;
  updatedAt: number;
}

export interface WidgetInstance {
  id: string;
  workspaceId: string;
  widgetId: string;
  title?: string;
  order: number;
  size: WidgetSize;
  hidden: boolean;
  locked: boolean;
  settings: Record<string, unknown>;
  createdAt: number;
  updatedAt: number;
}

export interface WidgetProps<TSettings extends Record<string, unknown> = Record<string, unknown>> {
  instance: WidgetInstance;
  settings: TSettings;
  isEditing: boolean;
  onUpdateSettings: (next: Partial<TSettings>) => void;
  refreshSignal: number;
  onNavigate?: (section: AppSection) => void;
}

export interface WidgetSettingsProps<TSettings extends Record<string, unknown> = Record<string, unknown>> {
  settings: TSettings;
  onChange: (next: Partial<TSettings>) => void;
}

export interface WidgetDefinition<TSettings extends Record<string, unknown> = Record<string, unknown>> {
  id: string;
  name: string;
  description: string;
  category: WidgetCategory;
  icon: string;
  defaultSize: WidgetSize;
  minSize: WidgetSize;
  maxSize?: WidgetSize;
  defaultSettings: TSettings;
  component: React.ComponentType<WidgetProps<TSettings>>;
  settingsComponent?: React.ComponentType<WidgetSettingsProps<TSettings>>;
  usesExternalApi?: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  workspaceId?: string;
  createdAt: number;
  updatedAt: number;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  tags: string[];
  collectionId?: string;
  pinned: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  description: string;
  tags: string[];
  collectionId?: string;
  createdAt: number;
  updatedAt: number;
}

export type ReadLaterCategory = 'Article' | 'Docs' | 'Video' | 'Tool' | 'Research';

export interface ReadLaterItem {
  id: string;
  title: string;
  url: string;
  category: ReadLaterCategory;
  note: string;
  read: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface SnippetItem {
  id: string;
  title: string;
  language: string;
  code: string;
  description: string;
  tags: string[];
  collectionId?: string;
  createdAt: number;
  updatedAt: number;
}

export interface CollectionItem {
  id: string;
  name: string;
  description: string;
  color: string;
  createdAt: number;
}

export interface GoalItem {
  id: string;
  title: string;
  targetCount: number;
  currentCount: number;
  dateKey: string;
  completed: boolean;
  createdAt: number;
}

export interface SavedRepository {
  id: string;
  fullName: string;
  name: string;
  owner: string;
  description: string;
  htmlUrl: string;
  language: string;
  stars: number;
  forks: number;
  topics: string[];
  savedAt: number;
}

export interface SavedPackage {
  id: string;
  ecosystem: 'npm' | 'pypi';
  name: string;
  version: string;
  description: string;
  homepageUrl?: string;
  repositoryUrl?: string;
  savedAt: number;
}

export interface KeyValuePair {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD';

export interface SavedApiRequest {
  id: string;
  name: string;
  method: HttpMethod;
  url: string;
  headers: KeyValuePair[];
  params: KeyValuePair[];
  body: string;
  createdAt: number;
  updatedAt: number;
}

export type BackgroundPreset = 'aurora' | 'horizon' | 'grid' | 'minimal';

export type AppLanguage = 'en' | 'ar';

export type WallpaperMode = 'preset' | 'remote' | 'local';

export interface StoredWallpaperRecord {
  id: string;
  name: string;
  mimeType: string;
  dataUrl: string;
  sizeBytes: number;
  sourceUrl?: string;
  createdAt: number;
}

export type AdhanVoiceId =
  | 'makkah'
  | 'madinah'
  | 'alafasy'
  | 'turkey'
  | 'nafees'
  | 'zahrani'
  | 'chime'
  | 'custom';

export type DhikrMode = 'both' | 'quran' | 'dhikr' | 'custom';

export type PrayerLocationMode = 'manual' | 'auto';

export interface StoredAudioRecord {
  id: string;
  name: string;
  mimeType: string;
  dataUrl: string;
  sizeBytes: number;
  createdAt: number;
}

export type HomepageSectionId =
  | 'hero'
  | 'search'
  | 'bookmarks-bar'
  | 'dhikr'
  | 'prayer'
  | 'quick-access'
  | 'quick-tools'
  | 'widgets';

export interface HomepageSectionConfig {
  id: HomepageSectionId;
  enabled: boolean;
}

export type ShortcutCategory =
  | 'Code'
  | 'Docs'
  | 'Cloud'
  | 'Design'
  | 'Community'
  | 'AI'
  | 'General';

export interface ShortcutItem {
  id: string;
  name: string;
  url: string;
  icon: string;
  category: ShortcutCategory;
  order: number;
  openInNewTab: boolean;
  favorite: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface CustomSearchEngineRecord {
  id: string;
  name: string;
  shortLabel: string;
  urlTemplate: string;
  order: number;
  createdAt: number;
}

export interface UserPreferences {
  id: 'default';
  theme: ThemeId;
  accentColor: string;
  cardOpacity: number;
  borderRadius: 'sharp' | 'medium' | 'rounded';
  widgetSpacing: 'compact' | 'comfortable' | 'spacious';
  density: 'compact' | 'default';
  sidebarCollapsed: boolean;
  defaultLanguageFilter: string;
  weatherCity: string;
  weatherLat: number;
  weatherLon: number;
  showWelcomeBanner: boolean;
  // Start page personalization (optional for backward compatibility with v1-v4 records)
  language?: AppLanguage;
  displayName?: string;
  backgroundPreset?: BackgroundPreset;
  wallpaperMode?: WallpaperMode;
  wallpaperUrl?: string;
  wallpaperId?: string;
  wallpaperBlur?: number;
  wallpaperDim?: number;
  wallpaperDailyRotate?: boolean;
  wallpaperDailySeed?: string;
  defaultSearchEngineId?: string;
  searchOpenInNewTab?: boolean;
  visibleShortcutsLimit?: number;
  shortcutsCollapsed?: boolean;
  shortcutOpenInNewTab?: boolean;
  showClockSeconds?: boolean;
  clockFormat24h?: boolean;
  homepageSections?: HomepageSectionConfig[];
  // Prayer times & Adhan
  prayerEnabled?: boolean;
  prayerShowCountdown?: boolean;
  prayerShowNextTime?: boolean;
  prayerShowAllTimes?: boolean;
  prayerLocationMode?: PrayerLocationMode;
  prayerCountry?: string;
  prayerCity?: string;
  prayerLat?: number;
  prayerLon?: number;
  prayerMethod?: number;
  prayerSchool?: 0 | 1;
  adhanEnabled?: boolean;
  adhanVoice?: AdhanVoiceId;
  adhanCustomAudioId?: string;
  adhanVolume?: number;
  // Daily Quran verse / Dhikr
  dhikrEnabled?: boolean;
  dhikrMode?: DhikrMode;
  dhikrCustomText?: string;
  dhikrCustomSource?: string;
  // Expanded design & surface customization
  uiStyle?: UiSurfaceStyle;
  uiBlur?: number;
  uiFontScale?: UiFontScale;
  // Quran audio player defaults
  quranReciter?: string;
  quranMode?: QuranPlayMode;
  quranNumber?: number;
  // GitHub profile plugin default
  githubUsername?: string;
  // Startup sound on new tab / browser open
  startupSoundMode?: 'off' | 'chime' | 'ayah';
  startupSoundAyah?: string;
  startupSoundVolume?: number;
  // ActivityWatch local desktop integration
  activityWatchEnabled?: boolean;
  activityWatchUrl?: string;
  activityWatchSyncPomodoro?: boolean;
  // Chrome bookmarks bar collapsed/compact display
  bookmarksBarCompact?: boolean;
}

export interface ChromeBookmarkLink {
  id: string;
  title: string;
  url: string;
}

export interface ChromeBookmarkFolder {
  id: string;
  name: string;
  color?: string;
  isGroup?: boolean;
  links: ChromeBookmarkLink[];
  createdAt: number;
}

export interface RssFeedSource {
  id: string;
  name: string;
  url: string;
  category: string;
  enabled: boolean;
  createdAt: number;
}

export interface CachedResponse {
  key: string;
  data: unknown;
  fetchedAt: number;
  ttlMs: number;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'info' | 'success' | 'warning' | 'error';
}
