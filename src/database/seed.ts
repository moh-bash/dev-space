import { db } from './db';
import type {
  BookmarkItem,
  CollectionItem,
  GoalItem,
  HomepageSectionConfig,
  NoteItem,
  SavedApiRequest,
  ShortcutItem,
  SnippetItem,
  TaskItem,
  UserPreferences,
  WidgetInstance,
  Workspace,
} from '@/src/types';

export const DEFAULT_HOMEPAGE_SECTIONS: HomepageSectionConfig[] = [
  { id: 'hero', enabled: true },
  { id: 'search', enabled: true },
  { id: 'dhikr', enabled: true },
  { id: 'prayer', enabled: true },
  { id: 'quick-access', enabled: true },
  { id: 'quick-tools', enabled: true },
  { id: 'widgets', enabled: true },
];

export const DEFAULT_PREFERENCES: UserPreferences = {
  id: 'default',
  theme: 'dark-premium',
  accentColor: '#3B82F6',
  cardOpacity: 1,
  borderRadius: 'medium',
  widgetSpacing: 'comfortable',
  density: 'default',
  sidebarCollapsed: false,
  defaultLanguageFilter: 'TypeScript',
  weatherCity: 'San Francisco',
  weatherLat: 37.7749,
  weatherLon: -122.4194,
  showWelcomeBanner: true,
  language: 'en',
  displayName: '',
  backgroundPreset: 'aurora',
  wallpaperMode: 'preset',
  wallpaperUrl: '',
  wallpaperId: '',
  wallpaperBlur: 0,
  wallpaperDim: 42,
  wallpaperDailyRotate: false,
  wallpaperDailySeed: '',
  defaultSearchEngineId: 'google',
  searchOpenInNewTab: false,
  visibleShortcutsLimit: 12,
  shortcutsCollapsed: true,
  shortcutOpenInNewTab: true,
  showClockSeconds: false,
  clockFormat24h: false,
  homepageSections: DEFAULT_HOMEPAGE_SECTIONS,
  prayerEnabled: true,
  prayerShowCountdown: true,
  prayerShowNextTime: true,
  prayerShowAllTimes: true,
  prayerLocationMode: 'manual',
  prayerCountry: 'Saudi Arabia',
  prayerCity: 'Makkah',
  prayerLat: 21.3891,
  prayerLon: 39.8579,
  prayerMethod: 4,
  prayerSchool: 0,
  adhanEnabled: true,
  adhanVoice: 'makkah',
  adhanCustomAudioId: '',
  adhanVolume: 0.85,
  dhikrEnabled: true,
  dhikrMode: 'both',
  dhikrCustomText: '',
  dhikrCustomSource: '',
  uiStyle: 'glass',
  uiBlur: 18,
  uiFontScale: 'md',
  quranReciter: 'ar.alafasy',
  quranMode: 'surah',
  quranNumber: 1,
  githubUsername: '',
  startupSoundMode: 'chime',
  startupSoundAyah: '1:1',
  startupSoundVolume: 0.6,
  activityWatchEnabled: false,
  activityWatchUrl: 'http://localhost:5600',
  activityWatchSyncPomodoro: true,
};

export function createDefaultShortcuts(now = Date.now()): ShortcutItem[] {
  const seed: Array<Pick<ShortcutItem, 'id' | 'name' | 'url' | 'icon' | 'category' | 'favorite'>> = [
    { id: 'sc_github', name: 'GitHub', url: 'https://github.com', icon: 'github', category: 'Code', favorite: true },
    { id: 'sc_github_repos', name: 'GitHub Repos', url: 'https://github.com?tab=repositories', icon: 'github-repos', category: 'Code', favorite: true },
    { id: 'sc_vercel', name: 'Vercel', url: 'https://vercel.com/dashboard', icon: 'vercel', category: 'Cloud', favorite: true },
    { id: 'sc_npm', name: 'npm', url: 'https://www.npmjs.com', icon: 'npm', category: 'Code', favorite: false },
    { id: 'sc_stackoverflow', name: 'Stack Overflow', url: 'https://stackoverflow.com', icon: 'stackoverflow', category: 'Community', favorite: false },
    { id: 'sc_mdn', name: 'MDN', url: 'https://developer.mozilla.org', icon: 'mdn', category: 'Docs', favorite: true },
    { id: 'sc_react', name: 'React Docs', url: 'https://react.dev', icon: 'react', category: 'Docs', favorite: false },
    { id: 'sc_nextjs', name: 'Next.js Docs', url: 'https://nextjs.org/docs', icon: 'nextjs', category: 'Docs', favorite: false },
    { id: 'sc_typescript', name: 'TypeScript', url: 'https://www.typescriptlang.org/docs', icon: 'typescript', category: 'Docs', favorite: false },
    { id: 'sc_discord', name: 'Discord', url: 'https://discord.com/app', icon: 'discord', category: 'Community', favorite: false },
    { id: 'sc_figma', name: 'Figma', url: 'https://www.figma.com', icon: 'figma', category: 'Design', favorite: false },
    { id: 'sc_chatgpt', name: 'ChatGPT', url: 'https://chatgpt.com', icon: 'chatgpt', category: 'AI', favorite: false },
  ];

  return seed.map((item, idx) => ({
    ...item,
    order: idx,
    openInNewTab: true,
    createdAt: now,
    updatedAt: now,
  }));
}

export const DEFAULT_DEVELOPMENT_WIDGETS: Array<{
  widgetId: string;
  size: { w: 1 | 2; h: 1 | 2 };
  settings?: Record<string, unknown>;
}> = [
  { widgetId: 'digital-clock', size: { w: 1, h: 1 }, settings: { format24h: false, showSeconds: true } },
  { widgetId: 'pomodoro-timer', size: { w: 1, h: 1 }, settings: { focusMinutes: 25, breakMinutes: 5 } },
  { widgetId: 'todo-list', size: { w: 1, h: 2 }, settings: { showCompleted: true } },
  { widgetId: 'github-trending', size: { w: 2, h: 2 }, settings: { language: 'TypeScript', limit: 6 } },
  { widgetId: 'hacker-news', size: { w: 1, h: 2 }, settings: { feed: 'top', limit: 8 } },
  { widgetId: 'quick-notes', size: { w: 2, h: 1 }, settings: {} },
  { widgetId: 'weather', size: { w: 1, h: 1 }, settings: { unit: 'C' } },
  { widgetId: 'npm-watcher', size: { w: 1, h: 1 }, settings: { packages: ['react', 'typescript', 'vite', 'zustand'] } },
];

export async function ensureSeededDatabase(): Promise<void> {
  const existingPrefs = await db.userPreferences.get('default');
  if (!existingPrefs) {
    await db.userPreferences.put(DEFAULT_PREFERENCES);
  }

  // Seed default developer shortcuts once even when upgrading an existing v1-v3 database
  const shortcutCount = await db.shortcuts.count();
  if (shortcutCount === 0) {
    await db.shortcuts.bulkPut(createDefaultShortcuts());
  }

  const workspaceCount = await db.workspaces.count();
  if (workspaceCount > 0) {
    return;
  }

  const now = Date.now();
  const todayKey = new Date().toISOString().slice(0, 10);

  const workspaces: Workspace[] = [
    {
      id: 'ws_development',
      name: 'Development',
      description: 'Daily engineering cockpit with GitHub, HN, tasks, and focus tools',
      icon: 'Code2',
      layoutMode: 'grid',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'ws_learning',
      name: 'Learning',
      description: 'Roadmaps, articles, cheat sheets, and study goals',
      icon: 'BookOpen',
      layoutMode: 'grid',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'ws_personal',
      name: 'Personal',
      description: 'Daily goals, quick links, notes, and weather',
      icon: 'Compass',
      layoutMode: 'grid',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const devWidgets: WidgetInstance[] = DEFAULT_DEVELOPMENT_WIDGETS.map((item, idx) => ({
    id: `wi_dev_${idx + 1}`,
    workspaceId: 'ws_development',
    widgetId: item.widgetId,
    order: idx,
    size: item.size,
    hidden: false,
    locked: false,
    settings: item.settings ?? {},
    createdAt: now,
    updatedAt: now,
  }));

  const learningWidgets: WidgetInstance[] = [
    {
      id: 'wi_learn_1',
      workspaceId: 'ws_learning',
      widgetId: 'learning-roadmaps',
      order: 0,
      size: { w: 2, h: 2 },
      hidden: false,
      locked: false,
      settings: { activeTrack: 'fullstack' },
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'wi_learn_2',
      workspaceId: 'ws_learning',
      widgetId: 'dev-articles',
      order: 1,
      size: { w: 2, h: 2 },
      hidden: false,
      locked: false,
      settings: { tag: 'typescript', limit: 6 },
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'wi_learn_3',
      workspaceId: 'ws_learning',
      widgetId: 'cheat-sheets',
      order: 2,
      size: { w: 2, h: 1 },
      hidden: false,
      locked: false,
      settings: { topic: 'git' },
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'wi_learn_4',
      workspaceId: 'ws_learning',
      widgetId: 'documentation-links',
      order: 3,
      size: { w: 2, h: 1 },
      hidden: false,
      locked: false,
      settings: {},
      createdAt: now,
      updatedAt: now,
    },
  ];

  const personalWidgets: WidgetInstance[] = [
    {
      id: 'wi_pers_1',
      workspaceId: 'ws_personal',
      widgetId: 'world-clock',
      order: 0,
      size: { w: 2, h: 1 },
      hidden: false,
      locked: false,
      settings: { zones: ['America/Los_Angeles', 'America/New_York', 'Europe/London', 'Asia/Tokyo'] },
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'wi_pers_2',
      workspaceId: 'ws_personal',
      widgetId: 'daily-goals',
      order: 1,
      size: { w: 1, h: 1 },
      hidden: false,
      locked: false,
      settings: {},
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'wi_pers_3',
      workspaceId: 'ws_personal',
      widgetId: 'weather',
      order: 2,
      size: { w: 1, h: 1 },
      hidden: false,
      locked: false,
      settings: { unit: 'C' },
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'wi_pers_4',
      workspaceId: 'ws_personal',
      widgetId: 'bookmarks',
      order: 3,
      size: { w: 2, h: 1 },
      hidden: false,
      locked: false,
      settings: {},
      createdAt: now,
      updatedAt: now,
    },
  ];

  const collections: CollectionItem[] = [
    {
      id: 'col_frontend',
      name: 'Frontend Architecture',
      description: 'Core React, TypeScript, and CSS references',
      color: '#3B82F6',
      createdAt: now,
    },
    {
      id: 'col_backend',
      name: 'Systems & APIs',
      description: 'HTTP specs, caching, and database references',
      color: '#06B6D4',
      createdAt: now,
    },
  ];

  const bookmarks: BookmarkItem[] = [
    {
      id: 'bm_1',
      title: 'MDN Web Docs',
      url: 'https://developer.mozilla.org',
      description: 'Authoritative web platform standards and API documentation.',
      tags: ['docs', 'web'],
      collectionId: 'col_frontend',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'bm_2',
      title: 'TypeScript Handbook',
      url: 'https://www.typescriptlang.org/docs/handbook/intro.html',
      description: 'Official TypeScript type system and compiler guide.',
      tags: ['typescript', 'docs'],
      collectionId: 'col_frontend',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'bm_3',
      title: 'GitHub REST API Docs',
      url: 'https://docs.github.com/en/rest',
      description: 'REST endpoints, pagination, and rate limits reference.',
      tags: ['github', 'api'],
      collectionId: 'col_backend',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const tasks: TaskItem[] = [
    {
      id: 'task_1',
      title: 'Review pull requests and check CI status',
      completed: false,
      priority: 'high',
      workspaceId: 'ws_development',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'task_2',
      title: 'Update dependencies and run Vitest suite',
      completed: true,
      priority: 'medium',
      workspaceId: 'ws_development',
      createdAt: now - 3600_000,
      updatedAt: now,
    },
    {
      id: 'task_3',
      title: 'Document local IndexedDB backup format',
      completed: false,
      priority: 'low',
      workspaceId: 'ws_development',
      createdAt: now - 7200_000,
      updatedAt: now,
    },
  ];

  const notes: NoteItem[] = [
    {
      id: 'note_1',
      title: 'Sprint Scratchpad',
      content:
        'Keep widget state cleanly separated from API adapter caching.\n\n- Ctrl/Cmd + K opens global command palette\n- All data persists locally in IndexedDB\n- Export JSON backups regularly from Settings',
      tags: ['workflow', 'notes'],
      collectionId: 'col_frontend',
      pinned: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const snippets: SnippetItem[] = [
    {
      id: 'snip_1',
      title: 'Fetch with AbortController Timeout',
      language: 'typescript',
      code: `export async function fetchWithTimeout(url: string, ms = 8000): Promise<Response> {\n  const controller = new AbortController();\n  const timer = setTimeout(() => controller.abort(), ms);\n  try {\n    return await fetch(url, { signal: controller.signal });\n  } finally {\n    clearTimeout(timer);\n  }\n}`,
      description: 'Safe browser fetch wrapper with automatic timeout cleanup.',
      tags: ['typescript', 'fetch', 'async'],
      collectionId: 'col_frontend',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'snip_2',
      title: 'SQLite / Postgres Upsert Pattern',
      language: 'sql',
      code: `INSERT INTO repositories (full_name, stars, updated_at)\nVALUES ($1, $2, NOW())\nON CONFLICT (full_name)\nDO UPDATE SET stars = EXCLUDED.stars, updated_at = NOW();`,
      description: 'Idempotent upsert for synced repository metadata.',
      tags: ['sql', 'database'],
      collectionId: 'col_backend',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const goals: GoalItem[] = [
    {
      id: 'goal_1',
      title: 'Deep Focus Pomodoros',
      targetCount: 4,
      currentCount: 1,
      dateKey: todayKey,
      completed: false,
      createdAt: now,
    },
    {
      id: 'goal_2',
      title: 'Code Reviews Completed',
      targetCount: 3,
      currentCount: 2,
      dateKey: todayKey,
      completed: false,
      createdAt: now,
    },
  ];

  const apiRequests: SavedApiRequest[] = [
    {
      id: 'req_1',
      name: 'GitHub TypeScript Trending Search',
      method: 'GET',
      url: 'https://api.github.com/search/repositories?q=language:typescript+stars:>1000&sort=stars&order=desc&per_page=5',
      headers: [{ id: 'h1', key: 'Accept', value: 'application/vnd.github+json', enabled: true }],
      params: [],
      body: '',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'req_2',
      name: 'Hacker News Top Stories',
      method: 'GET',
      url: 'https://hacker-news.firebaseio.com/v0/topstories.json',
      headers: [],
      params: [],
      body: '',
      createdAt: now,
      updatedAt: now,
    },
  ];

  await db.transaction(
    'rw',
    [
      db.workspaces,
      db.widgetInstances,
      db.collections,
      db.bookmarks,
      db.tasks,
      db.notes,
      db.snippets,
      db.goals,
      db.apiRequests,
    ],
    async () => {
      await db.workspaces.bulkPut(workspaces);
      await db.widgetInstances.bulkPut([...devWidgets, ...learningWidgets, ...personalWidgets]);
      await db.collections.bulkPut(collections);
      await db.bookmarks.bulkPut(bookmarks);
      await db.tasks.bulkPut(tasks);
      await db.notes.bulkPut(notes);
      await db.snippets.bulkPut(snippets);
      await db.goals.bulkPut(goals);
      await db.apiRequests.bulkPut(apiRequests);
    },
  );
}
