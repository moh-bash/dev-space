import type { WidgetCategory, WidgetDefinition } from '@/src/types';
import { TodoWidget } from '../productivity/TodoWidget';
import { QuickNotesWidget } from '../productivity/QuickNotesWidget';
import { BookmarksWidget } from '../productivity/BookmarksWidget';
import { DigitalClockSettingsPanel, DigitalClockWidget } from '../productivity/DigitalClockWidget';
import { PomodoroSettingsPanel, PomodoroWidget } from '../productivity/PomodoroWidget';
import { GitHubTrendingWidget } from '../developer/GitHubTrendingWidget';
import { GitHubReleasesSettingsPanel, GitHubReleasesWidget } from '../developer/GitHubReleasesWidget';
import { NpmWatcherWidget } from '../developer/NpmWatcherWidget';
import { PypiExplorerWidget } from '../developer/PypiExplorerWidget';
import { GitHubSearchWidget } from '../developer/GitHubSearchWidget';
import { GitHubProfileWidget } from '../developer/GitHubProfileWidget';
import { HackerNewsWidget } from '../news/HackerNewsWidget';
import { DevArticlesWidget } from '../news/DevArticlesWidget';
import { WeatherWidget } from '../information/WeatherWidget';
import { WorldClockWidget } from '../information/WorldClockWidget';
import { PrayerTimesWidget } from '../information/PrayerTimesWidget';
import { DocumentationLinksWidget } from '../resources/DocumentationLinksWidget';
import { LearningRoadmapsWidget } from '../resources/LearningRoadmapsWidget';
import { CheatSheetsWidget } from '../resources/CheatSheetsWidget';
import { DailyGoalsWidget } from '../personal/DailyGoalsWidget';
import { QuickLinksWidget } from '../personal/QuickLinksWidget';
import { SavedSnippetsWidget } from '../personal/SavedSnippetsWidget';
import { QuranPlayerWidget } from '../personal/QuranPlayerWidget';
import { ReadLaterWidget } from '../personal/ReadLaterWidget';
import { RssReaderWidget } from '../news/RssReaderWidget';
import { ActivityWatchWidget } from '../productivity/ActivityWatchWidget';

export const WIDGET_CATEGORY_LABELS: Record<WidgetCategory, string> = {
  productivity: 'Productivity',
  developer: 'Developer',
  news: 'News',
  information: 'Information',
  resources: 'Resources',
  tools: 'Tools',
  design: 'Design',
  personal: 'Personal',
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const WIDGET_REGISTRY: WidgetDefinition<any>[] = [
  // Productivity
  {
    id: 'todo-list',
    name: 'Todo List',
    description: 'Manage prioritized engineering tasks stored locally in IndexedDB.',
    category: 'productivity',
    icon: 'CheckSquare',
    defaultSize: { w: 1, h: 2 },
    minSize: { w: 1, h: 1 },
    maxSize: { w: 2, h: 2 },
    defaultSettings: { showCompleted: true },
    component: TodoWidget,
  },
  {
    id: 'quick-notes',
    name: 'Quick Notes',
    description: 'Scratchpad synced directly to your personal Notes library.',
    category: 'productivity',
    icon: 'FileText',
    defaultSize: { w: 2, h: 1 },
    minSize: { w: 1, h: 1 },
    maxSize: { w: 2, h: 2 },
    defaultSettings: {},
    component: QuickNotesWidget,
  },
  {
    id: 'bookmarks',
    name: 'Bookmarks',
    description: 'Quick-access web bookmarks stored locally in your Library.',
    category: 'productivity',
    icon: 'Bookmark',
    defaultSize: { w: 2, h: 1 },
    minSize: { w: 1, h: 1 },
    maxSize: { w: 2, h: 2 },
    defaultSettings: {},
    component: BookmarksWidget,
  },
  {
    id: 'digital-clock',
    name: 'Digital Clock',
    description: 'High-contrast tabular digital clock with 12h/24h toggle.',
    category: 'productivity',
    icon: 'Clock',
    defaultSize: { w: 1, h: 1 },
    minSize: { w: 1, h: 1 },
    maxSize: { w: 2, h: 1 },
    defaultSettings: { format24h: false, showSeconds: true },
    component: DigitalClockWidget,
    settingsComponent: DigitalClockSettingsPanel,
  },
  {
    id: 'pomodoro-timer',
    name: 'Pomodoro Timer',
    description: 'Focus and break interval timer with subtle completion chime.',
    category: 'productivity',
    icon: 'Timer',
    defaultSize: { w: 1, h: 1 },
    minSize: { w: 1, h: 1 },
    maxSize: { w: 2, h: 1 },
    defaultSettings: { focusMinutes: 25, breakMinutes: 5 },
    component: PomodoroWidget,
    settingsComponent: PomodoroSettingsPanel,
  },
  {
    id: 'activity-watch',
    name: 'ActivityWatch',
    description: 'Live local time-tracking stats, top apps/sites, and Pomodoro sync via localhost:5600.',
    category: 'productivity',
    icon: 'Activity',
    defaultSize: { w: 2, h: 2 },
    minSize: { w: 1, h: 2 },
    maxSize: { w: 2, h: 2 },
    defaultSettings: {},
    component: ActivityWatchWidget,
    usesExternalApi: true,
  },

  // Developer
  {
    id: 'github-trending',
    name: 'GitHub Trending',
    description: 'Discover fast-growing public GitHub repositories by language.',
    category: 'developer',
    icon: 'Flame',
    defaultSize: { w: 2, h: 2 },
    minSize: { w: 1, h: 2 },
    maxSize: { w: 2, h: 2 },
    defaultSettings: { language: 'TypeScript', limit: 6 },
    component: GitHubTrendingWidget,
    usesExternalApi: true,
  },
  {
    id: 'github-releases',
    name: 'GitHub Releases',
    description: 'Track latest releases across your watched open-source repositories.',
    category: 'developer',
    icon: 'Tag',
    defaultSize: { w: 1, h: 2 },
    minSize: { w: 1, h: 1 },
    maxSize: { w: 2, h: 2 },
    defaultSettings: {
      repos: ['facebook/react', 'vitejs/vite', 'microsoft/TypeScript', 'tailwindlabs/tailwindcss'],
    },
    component: GitHubReleasesWidget,
    settingsComponent: GitHubReleasesSettingsPanel,
    usesExternalApi: true,
  },
  {
    id: 'npm-watcher',
    name: 'npm Package Watcher',
    description: 'Monitor latest published versions on the official npm registry.',
    category: 'developer',
    icon: 'Package',
    defaultSize: { w: 1, h: 1 },
    minSize: { w: 1, h: 1 },
    maxSize: { w: 2, h: 2 },
    defaultSettings: { packages: ['react', 'typescript', 'vite', 'zustand'] },
    component: NpmWatcherWidget,
    usesExternalApi: true,
  },
  {
    id: 'pypi-explorer',
    name: 'PyPI Package Explorer',
    description: 'Inspect Python package versions and summaries via PyPI JSON API.',
    category: 'developer',
    icon: 'Package',
    defaultSize: { w: 1, h: 2 },
    minSize: { w: 1, h: 1 },
    maxSize: { w: 2, h: 2 },
    defaultSettings: { packages: ['fastapi', 'pydantic', 'ruff', 'httpx'] },
    component: PypiExplorerWidget,
    usesExternalApi: true,
  },
  {
    id: 'github-search',
    name: 'GitHub Repository Search',
    description: 'Search public GitHub repositories and save favorites to Library.',
    category: 'developer',
    icon: 'Search',
    defaultSize: { w: 1, h: 2 },
    minSize: { w: 1, h: 1 },
    maxSize: { w: 2, h: 2 },
    defaultSettings: { lastQuery: 'zustand' },
    component: GitHubSearchWidget,
    usesExternalApi: true,
  },
  {
    id: 'github-profile',
    name: 'GitHub Profile',
    description: 'Enter any GitHub username to inspect avatar, stats, languages, and recent repos.',
    category: 'developer',
    icon: 'User',
    defaultSize: { w: 2, h: 2 },
    minSize: { w: 1, h: 1 },
    maxSize: { w: 2, h: 2 },
    defaultSettings: { username: '' },
    component: GitHubProfileWidget,
    usesExternalApi: true,
  },

  // News
  {
    id: 'hacker-news',
    name: 'Hacker News',
    description: 'Top, best, and newest engineering stories from Hacker News.',
    category: 'news',
    icon: 'Newspaper',
    defaultSize: { w: 1, h: 2 },
    minSize: { w: 1, h: 1 },
    maxSize: { w: 2, h: 2 },
    defaultSettings: { feed: 'top', limit: 8 },
    component: HackerNewsWidget,
    usesExternalApi: true,
  },
  {
    id: 'dev-articles',
    name: 'DEV Articles',
    description: 'Developer community articles filtered by technical tags.',
    category: 'news',
    icon: 'BookOpen',
    defaultSize: { w: 2, h: 2 },
    minSize: { w: 1, h: 1 },
    maxSize: { w: 2, h: 2 },
    defaultSettings: { tag: 'typescript', limit: 6 },
    component: DevArticlesWidget,
    usesExternalApi: true,
  },
  {
    id: 'rss-reader',
    name: 'Tech News RSS Reader',
    description: 'Follow custom developer blogs and tech feeds with one-click Save to Read Later.',
    category: 'news',
    icon: 'Rss',
    defaultSize: { w: 2, h: 2 },
    minSize: { w: 1, h: 2 },
    maxSize: { w: 2, h: 2 },
    defaultSettings: {},
    component: RssReaderWidget,
    usesExternalApi: true,
  },

  // Information
  {
    id: 'weather',
    name: 'Weather',
    description: 'Live local conditions and 3-day outlook powered by Open-Meteo.',
    category: 'information',
    icon: 'CloudSun',
    defaultSize: { w: 1, h: 1 },
    minSize: { w: 1, h: 1 },
    maxSize: { w: 2, h: 1 },
    defaultSettings: { unit: 'C' },
    component: WeatherWidget,
    usesExternalApi: true,
  },
  {
    id: 'world-clock',
    name: 'World Clock',
    description: 'Track distributed team timezones side by side.',
    category: 'information',
    icon: 'Globe',
    defaultSize: { w: 2, h: 1 },
    minSize: { w: 1, h: 1 },
    maxSize: { w: 2, h: 1 },
    defaultSettings: {
      zones: ['America/Los_Angeles', 'America/New_York', 'Europe/London', 'Asia/Tokyo'],
    },
    component: WorldClockWidget,
  },
  {
    id: 'prayer-times',
    name: 'Prayer Times',
    description: 'Live AlAdhan prayer countdown, next prayer time, and daily schedule plugin.',
    category: 'information',
    icon: 'MoonStar',
    defaultSize: { w: 1, h: 2 },
    minSize: { w: 1, h: 1 },
    maxSize: { w: 2, h: 2 },
    defaultSettings: { showAll: true, showCountdown: true, showNextTime: true },
    component: PrayerTimesWidget,
    usesExternalApi: true,
  },

  // Resources
  {
    id: 'documentation-links',
    name: 'Documentation Links',
    description: 'Searchable quick launcher for official language and framework docs.',
    category: 'resources',
    icon: 'BookOpen',
    defaultSize: { w: 2, h: 1 },
    minSize: { w: 1, h: 1 },
    maxSize: { w: 2, h: 2 },
    defaultSettings: {},
    component: DocumentationLinksWidget,
  },
  {
    id: 'learning-roadmaps',
    name: 'Learning Roadmaps',
    description: 'Interactive skill track checklists across engineering disciplines.',
    category: 'resources',
    icon: 'Map',
    defaultSize: { w: 2, h: 2 },
    minSize: { w: 1, h: 2 },
    maxSize: { w: 2, h: 2 },
    defaultSettings: { activeTrack: 'fullstack', completedSteps: [] },
    component: LearningRoadmapsWidget,
  },
  {
    id: 'cheat-sheets',
    name: 'Cheat Sheets',
    description: 'Copy-ready command references for Git, Docker, HTTP, and Regex.',
    category: 'resources',
    icon: 'FileCode2',
    defaultSize: { w: 2, h: 1 },
    minSize: { w: 1, h: 1 },
    maxSize: { w: 2, h: 2 },
    defaultSettings: { topic: 'git' },
    component: CheatSheetsWidget,
  },

  // Personal
  {
    id: 'daily-goals',
    name: 'Daily Goals',
    description: 'Lightweight daily target counters persisted in IndexedDB.',
    category: 'personal',
    icon: 'Target',
    defaultSize: { w: 1, h: 1 },
    minSize: { w: 1, h: 1 },
    maxSize: { w: 2, h: 2 },
    defaultSettings: {},
    component: DailyGoalsWidget,
  },
  {
    id: 'quick-links',
    name: 'Quick Links',
    description: 'Custom workspace shortcut tiles for tools you open every day.',
    category: 'personal',
    icon: 'ExternalLink',
    defaultSize: { w: 1, h: 1 },
    minSize: { w: 1, h: 1 },
    maxSize: { w: 2, h: 2 },
    defaultSettings: {},
    component: QuickLinksWidget,
  },
  {
    id: 'saved-snippets',
    name: 'Saved Snippets',
    description: 'Browse and copy code snippets directly from your Personal Library.',
    category: 'personal',
    icon: 'Code2',
    defaultSize: { w: 2, h: 1 },
    minSize: { w: 1, h: 1 },
    maxSize: { w: 2, h: 2 },
    defaultSettings: {},
    component: SavedSnippetsWidget,
  },
  {
    id: 'quran-player',
    name: 'Quran Audio Player',
    description: 'Listen by Surah, Page, or Juz with 12 verified open-source reciters.',
    category: 'personal',
    icon: 'Headphones',
    defaultSize: { w: 2, h: 2 },
    minSize: { w: 1, h: 1 },
    maxSize: { w: 2, h: 2 },
    defaultSettings: { mode: 'surah', number: 1, reciterId: 'ar.alafasy' },
    component: QuranPlayerWidget,
    usesExternalApi: true,
  },
  {
    id: 'read-later',
    name: 'Read Later',
    description: 'Quick reading list to save articles, docs, and videos with categories and fast search.',
    category: 'personal',
    icon: 'BookMarked',
    defaultSize: { w: 2, h: 2 },
    minSize: { w: 1, h: 1 },
    maxSize: { w: 2, h: 2 },
    defaultSettings: {},
    component: ReadLaterWidget,
  },
];

export function getWidgetDefinition(widgetId: string): WidgetDefinition | undefined {
  return WIDGET_REGISTRY.find((w) => w.id === widgetId);
}

/**
 * Validates and normalizes persisted widget settings against widget defaults
 * so corrupted JSON or out-of-range values never break a widget.
 */
export function sanitizeWidgetSettings(
  widgetId: string,
  rawSettings: Record<string, unknown> | undefined,
): Record<string, unknown> {
  const def = getWidgetDefinition(widgetId);
  if (!def) return rawSettings ?? {};
  const merged: Record<string, unknown> = {
    ...def.defaultSettings,
    ...(rawSettings && typeof rawSettings === 'object' ? rawSettings : {}),
  };

  if (typeof merged.limit === 'number' || (merged.limit !== undefined && !Number.isFinite(Number(merged.limit)))) {
    const num = Number(merged.limit);
    merged.limit = Number.isFinite(num) ? Math.min(25, Math.max(1, Math.round(num))) : def.defaultSettings.limit;
  }
  if (widgetId === 'pomodoro-timer') {
    const fm = Number(merged.focusMinutes);
    const bm = Number(merged.breakMinutes);
    merged.focusMinutes = Number.isFinite(fm) ? Math.min(90, Math.max(5, Math.round(fm))) : 25;
    merged.breakMinutes = Number.isFinite(bm) ? Math.min(30, Math.max(1, Math.round(bm))) : 5;
  }
  for (const arrayKey of ['repos', 'packages', 'zones', 'completedSteps', 'links']) {
    if (arrayKey in def.defaultSettings && !Array.isArray(merged[arrayKey])) {
      merged[arrayKey] = def.defaultSettings[arrayKey];
    }
  }
  return merged;
}
