import { z } from 'zod';
import { db, DB_SCHEMA_VERSION } from '../db';
import {
  createDefaultShortcuts,
  DEFAULT_DEVELOPMENT_WIDGETS,
  DEFAULT_HOMEPAGE_SECTIONS,
  DEFAULT_PREFERENCES,
  ensureSeededDatabase,
} from '../seed';
import { generateId, isSafeHttpUrl } from '@/src/lib/security';
import { validateSearchUrlTemplate } from '@/src/lib/searchEngines';
import { validateWallpaperUrl } from '@/src/lib/wallpapers';
import type {
  BookmarkItem,
  ChromeBookmarkFolder,
  CollectionItem,
  CustomSearchEngineRecord,
  GoalItem,
  NoteItem,
  ReadLaterCategory,
  ReadLaterItem,
  RssFeedSource,
  SavedApiRequest,
  SavedPackage,
  SavedRepository,
  ShortcutCategory,
  ShortcutItem,
  SnippetItem,
  StoredAudioRecord,
  StoredWallpaperRecord,
  TaskItem,
  UserPreferences,
  WidgetInstance,
  WidgetSize,
  Workspace,
  WorkspaceLayoutMode,
} from '@/src/types';

export const workspaceRepo = {
  async list(): Promise<Workspace[]> {
    return db.workspaces.orderBy('createdAt').toArray();
  },
  async get(id: string): Promise<Workspace | undefined> {
    return db.workspaces.get(id);
  },
  async create(input: { name: string; description: string; icon?: string; layoutMode?: WorkspaceLayoutMode }): Promise<Workspace> {
    const now = Date.now();
    const workspace: Workspace = {
      id: generateId('ws'),
      name: input.name.trim(),
      description: input.description.trim(),
      icon: input.icon ?? 'Layers',
      layoutMode: input.layoutMode ?? 'grid',
      createdAt: now,
      updatedAt: now,
    };
    await db.workspaces.put(workspace);
    return workspace;
  },
  async update(id: string, patch: Partial<Omit<Workspace, 'id' | 'createdAt'>>): Promise<void> {
    await db.workspaces.update(id, { ...patch, updatedAt: Date.now() });
  },
  async remove(id: string): Promise<void> {
    await db.transaction('rw', db.workspaces, db.widgetInstances, db.tasks, async () => {
      await db.widgetInstances.where('workspaceId').equals(id).delete();
      await db.tasks.where('workspaceId').equals(id).delete();
      await db.workspaces.delete(id);
    });
  },
};

export const widgetRepo = {
  async listByWorkspace(workspaceId: string): Promise<WidgetInstance[]> {
    return db.widgetInstances.where('workspaceId').equals(workspaceId).sortBy('order');
  },
  async add(input: {
    workspaceId: string;
    widgetId: string;
    size: WidgetSize;
    settings?: Record<string, unknown>;
    title?: string;
  }): Promise<WidgetInstance> {
    const existing = await this.listByWorkspace(input.workspaceId);
    const maxOrder = existing.reduce((acc, w) => Math.max(acc, w.order), -1);
    const now = Date.now();
    const instance: WidgetInstance = {
      id: generateId('wi'),
      workspaceId: input.workspaceId,
      widgetId: input.widgetId,
      title: input.title,
      order: maxOrder + 1,
      size: input.size,
      hidden: false,
      locked: false,
      settings: input.settings ?? {},
      createdAt: now,
      updatedAt: now,
    };
    await db.widgetInstances.put(instance);
    return instance;
  },
  async update(id: string, patch: Partial<Omit<WidgetInstance, 'id' | 'createdAt'>>): Promise<void> {
    await db.widgetInstances.update(id, { ...patch, updatedAt: Date.now() });
  },
  async replaceWorkspaceLayout(workspaceId: string, instances: WidgetInstance[]): Promise<void> {
    await db.transaction('rw', db.widgetInstances, async () => {
      await db.widgetInstances.where('workspaceId').equals(workspaceId).delete();
      if (instances.length > 0) {
        await db.widgetInstances.bulkPut(instances);
      }
    });
  },
  async remove(id: string): Promise<void> {
    await db.widgetInstances.delete(id);
  },
  async restoreDefaultForWorkspace(workspaceId: string): Promise<WidgetInstance[]> {
    const now = Date.now();
    const defaults: WidgetInstance[] = DEFAULT_DEVELOPMENT_WIDGETS.map((item, idx) => ({
      id: generateId('wi'),
      workspaceId,
      widgetId: item.widgetId,
      order: idx,
      size: item.size,
      hidden: false,
      locked: false,
      settings: item.settings ?? {},
      createdAt: now,
      updatedAt: now,
    }));
    await this.replaceWorkspaceLayout(workspaceId, defaults);
    return defaults;
  },
};

export const taskRepo = {
  async list(): Promise<TaskItem[]> {
    return db.tasks.orderBy('createdAt').reverse().toArray();
  },
  async create(input: { title: string; priority?: TaskItem['priority']; workspaceId?: string }): Promise<TaskItem> {
    const now = Date.now();
    const item: TaskItem = {
      id: generateId('task'),
      title: input.title.trim(),
      completed: false,
      priority: input.priority ?? 'medium',
      workspaceId: input.workspaceId,
      createdAt: now,
      updatedAt: now,
    };
    await db.tasks.put(item);
    return item;
  },
  async toggle(id: string): Promise<void> {
    const item = await db.tasks.get(id);
    if (!item) return;
    await db.tasks.update(id, { completed: !item.completed, updatedAt: Date.now() });
  },
  async update(id: string, patch: Partial<TaskItem>): Promise<void> {
    await db.tasks.update(id, { ...patch, updatedAt: Date.now() });
  },
  async remove(id: string): Promise<void> {
    await db.tasks.delete(id);
  },
};

export const noteRepo = {
  async list(): Promise<NoteItem[]> {
    return db.notes.orderBy('updatedAt').reverse().toArray();
  },
  async create(input: { title: string; content: string; tags?: string[]; collectionId?: string; pinned?: boolean }): Promise<NoteItem> {
    const now = Date.now();
    const item: NoteItem = {
      id: generateId('note'),
      title: input.title.trim() || 'Untitled Note',
      content: input.content,
      tags: input.tags ?? [],
      collectionId: input.collectionId,
      pinned: input.pinned ?? false,
      createdAt: now,
      updatedAt: now,
    };
    await db.notes.put(item);
    return item;
  },
  async update(id: string, patch: Partial<NoteItem>): Promise<void> {
    await db.notes.update(id, { ...patch, updatedAt: Date.now() });
  },
  async remove(id: string): Promise<void> {
    await db.notes.delete(id);
  },
};

export const bookmarkRepo = {
  async list(): Promise<BookmarkItem[]> {
    return db.bookmarks.orderBy('updatedAt').reverse().toArray();
  },
  async create(input: {
    title: string;
    url: string;
    description?: string;
    tags?: string[];
    collectionId?: string;
  }): Promise<BookmarkItem> {
    const now = Date.now();
    const item: BookmarkItem = {
      id: generateId('bm'),
      title: input.title.trim(),
      url: input.url.trim(),
      description: input.description?.trim() ?? '',
      tags: input.tags ?? [],
      collectionId: input.collectionId,
      createdAt: now,
      updatedAt: now,
    };
    await db.bookmarks.put(item);
    return item;
  },
  async update(id: string, patch: Partial<BookmarkItem>): Promise<void> {
    await db.bookmarks.update(id, { ...patch, updatedAt: Date.now() });
  },
  async remove(id: string): Promise<void> {
    await db.bookmarks.delete(id);
  },
};

export const readLaterRepo = {
  async list(): Promise<ReadLaterItem[]> {
    return db.readLater.orderBy('createdAt').reverse().toArray();
  },
  async create(input: {
    title: string;
    url: string;
    category?: ReadLaterCategory;
    note?: string;
  }): Promise<ReadLaterItem> {
    const trimmedUrl = input.url.trim();
    if (!isSafeHttpUrl(trimmedUrl)) {
      throw new Error('URL must start with http:// or https://');
    }
    const now = Date.now();
    let fallbackTitle = trimmedUrl;
    try {
      fallbackTitle = new URL(trimmedUrl).hostname.replace(/^www\./, '');
    } catch {
      // keep trimmedUrl
    }
    const item: ReadLaterItem = {
      id: generateId('rl'),
      title: input.title.trim() || fallbackTitle,
      url: trimmedUrl,
      category: input.category ?? 'Article',
      note: input.note?.trim() ?? '',
      read: false,
      createdAt: now,
      updatedAt: now,
    };
    await db.readLater.put(item);
    return item;
  },
  async toggleRead(id: string): Promise<void> {
    const item = await db.readLater.get(id);
    if (!item) return;
    await db.readLater.update(id, { read: !item.read, updatedAt: Date.now() });
  },
  async update(id: string, patch: Partial<Omit<ReadLaterItem, 'id' | 'createdAt'>>): Promise<void> {
    if (patch.url !== undefined && !isSafeHttpUrl(patch.url.trim())) {
      throw new Error('URL must start with http:// or https://');
    }
    const sanitized = patch.url !== undefined ? { ...patch, url: patch.url.trim() } : patch;
    await db.readLater.update(id, { ...sanitized, updatedAt: Date.now() });
  },
  async remove(id: string): Promise<void> {
    await db.readLater.delete(id);
  },
};

export const snippetRepo = {
  async list(): Promise<SnippetItem[]> {
    return db.snippets.orderBy('updatedAt').reverse().toArray();
  },
  async create(input: {
    title: string;
    language: string;
    code: string;
    description?: string;
    tags?: string[];
    collectionId?: string;
  }): Promise<SnippetItem> {
    const now = Date.now();
    const item: SnippetItem = {
      id: generateId('snip'),
      title: input.title.trim(),
      language: input.language.trim() || 'typescript',
      code: input.code,
      description: input.description?.trim() ?? '',
      tags: input.tags ?? [],
      collectionId: input.collectionId,
      createdAt: now,
      updatedAt: now,
    };
    await db.snippets.put(item);
    return item;
  },
  async update(id: string, patch: Partial<SnippetItem>): Promise<void> {
    await db.snippets.update(id, { ...patch, updatedAt: Date.now() });
  },
  async remove(id: string): Promise<void> {
    await db.snippets.delete(id);
  },
};

export const collectionRepo = {
  async list(): Promise<CollectionItem[]> {
    return db.collections.orderBy('createdAt').toArray();
  },
  async create(input: { name: string; description?: string; color?: string }): Promise<CollectionItem> {
    const item: CollectionItem = {
      id: generateId('col'),
      name: input.name.trim(),
      description: input.description?.trim() ?? '',
      color: input.color ?? '#3B82F6',
      createdAt: Date.now(),
    };
    await db.collections.put(item);
    return item;
  },
  async remove(id: string): Promise<void> {
    await db.transaction('rw', db.collections, db.bookmarks, db.notes, db.snippets, async () => {
      await db.bookmarks.where('collectionId').equals(id).modify({ collectionId: undefined });
      await db.notes.where('collectionId').equals(id).modify({ collectionId: undefined });
      await db.snippets.where('collectionId').equals(id).modify({ collectionId: undefined });
      await db.collections.delete(id);
    });
  },
};

export const goalRepo = {
  async list(): Promise<GoalItem[]> {
    return db.goals.orderBy('createdAt').toArray();
  },
  async create(input: { title: string; targetCount: number }): Promise<GoalItem> {
    const item: GoalItem = {
      id: generateId('goal'),
      title: input.title.trim(),
      targetCount: Math.max(1, input.targetCount),
      currentCount: 0,
      dateKey: new Date().toISOString().slice(0, 10),
      completed: false,
      createdAt: Date.now(),
    };
    await db.goals.put(item);
    return item;
  },
  async increment(id: string, delta: number): Promise<void> {
    const goal = await db.goals.get(id);
    if (!goal) return;
    const next = Math.max(0, Math.min(goal.targetCount, goal.currentCount + delta));
    await db.goals.update(id, {
      currentCount: next,
      completed: next >= goal.targetCount,
    });
  },
  async remove(id: string): Promise<void> {
    await db.goals.delete(id);
  },
};

export const savedRepoRepo = {
  async list(): Promise<SavedRepository[]> {
    return db.savedRepositories.orderBy('savedAt').reverse().toArray();
  },
  async save(repo: Omit<SavedRepository, 'id' | 'savedAt'>): Promise<SavedRepository> {
    const existing = await db.savedRepositories.where('fullName').equals(repo.fullName).first();
    const item: SavedRepository = {
      ...repo,
      id: existing?.id ?? generateId('repo'),
      savedAt: Date.now(),
    };
    await db.savedRepositories.put(item);
    return item;
  },
  async remove(id: string): Promise<void> {
    await db.savedRepositories.delete(id);
  },
  async removeByFullName(fullName: string): Promise<void> {
    await db.savedRepositories.where('fullName').equals(fullName).delete();
  },
};

export const savedPkgRepo = {
  async list(): Promise<SavedPackage[]> {
    return db.savedPackages.orderBy('savedAt').reverse().toArray();
  },
  async save(pkg: Omit<SavedPackage, 'id' | 'savedAt'>): Promise<SavedPackage> {
    const keyId = `${pkg.ecosystem}:${pkg.name}`;
    const item: SavedPackage = {
      ...pkg,
      id: keyId,
      savedAt: Date.now(),
    };
    await db.savedPackages.put(item);
    return item;
  },
  async remove(id: string): Promise<void> {
    await db.savedPackages.delete(id);
  },
};

export const apiRequestRepo = {
  async list(): Promise<SavedApiRequest[]> {
    return db.apiRequests.orderBy('updatedAt').reverse().toArray();
  },
  async save(req: Omit<SavedApiRequest, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<SavedApiRequest> {
    const now = Date.now();
    const existing = req.id ? await db.apiRequests.get(req.id) : undefined;
    const item: SavedApiRequest = {
      id: req.id ?? generateId('req'),
      name: req.name.trim() || 'Untitled Request',
      method: req.method,
      url: req.url,
      headers: req.headers,
      params: req.params,
      body: req.body,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    await db.apiRequests.put(item);
    return item;
  },
  async remove(id: string): Promise<void> {
    await db.apiRequests.delete(id);
  },
};

export const shortcutRepo = {
  async list(): Promise<ShortcutItem[]> {
    return db.shortcuts.orderBy('order').toArray();
  },
  async create(input: {
    name: string;
    url: string;
    icon?: string;
    category?: ShortcutCategory;
    openInNewTab?: boolean;
    favorite?: boolean;
  }): Promise<ShortcutItem> {
    const trimmedUrl = input.url.trim();
    if (!isSafeHttpUrl(trimmedUrl)) {
      throw new Error('Shortcut URL must start with http:// or https://');
    }
    const existing = await this.list();
    const maxOrder = existing.reduce((acc, s) => Math.max(acc, s.order), -1);
    const now = Date.now();
    const item: ShortcutItem = {
      id: generateId('sc'),
      name: input.name.trim(),
      url: trimmedUrl,
      icon: input.icon?.trim() || 'globe',
      category: input.category ?? 'General',
      order: maxOrder + 1,
      openInNewTab: input.openInNewTab ?? true,
      favorite: input.favorite ?? false,
      createdAt: now,
      updatedAt: now,
    };
    await db.shortcuts.put(item);
    return item;
  },
  async update(id: string, patch: Partial<Omit<ShortcutItem, 'id' | 'createdAt'>>): Promise<void> {
    if (patch.url !== undefined && !isSafeHttpUrl(patch.url.trim())) {
      throw new Error('Shortcut URL must start with http:// or https://');
    }
    const sanitized = patch.url !== undefined ? { ...patch, url: patch.url.trim() } : patch;
    await db.shortcuts.update(id, { ...sanitized, updatedAt: Date.now() });
  },
  async reorder(ordered: ShortcutItem[]): Promise<ShortcutItem[]> {
    const now = Date.now();
    const normalized = ordered.map((item, idx) => ({
      ...item,
      order: idx,
      updatedAt: now,
    }));
    await db.transaction('rw', db.shortcuts, async () => {
      await db.shortcuts.bulkPut(normalized);
    });
    return normalized;
  },
  async remove(id: string): Promise<void> {
    await db.shortcuts.delete(id);
  },
  async resetDefaults(): Promise<ShortcutItem[]> {
    const defaults = createDefaultShortcuts();
    await db.transaction('rw', db.shortcuts, async () => {
      await db.shortcuts.clear();
      await db.shortcuts.bulkPut(defaults);
    });
    return defaults;
  },
};

export const searchEngineRepo = {
  async list(): Promise<CustomSearchEngineRecord[]> {
    return db.searchEngines.orderBy('order').toArray();
  },
  async create(input: {
    name: string;
    shortLabel?: string;
    urlTemplate: string;
  }): Promise<CustomSearchEngineRecord> {
    const validation = validateSearchUrlTemplate(input.urlTemplate);
    if (!validation.valid) {
      throw new Error(validation.reason ?? 'Invalid search URL template.');
    }
    const existing = await this.list();
    const maxOrder = existing.reduce((acc, e) => Math.max(acc, e.order), -1);
    const name = input.name.trim();
    const record: CustomSearchEngineRecord = {
      id: generateId('eng'),
      name,
      shortLabel: (input.shortLabel?.trim() || name).slice(0, 14),
      urlTemplate: input.urlTemplate.trim(),
      order: maxOrder + 1,
      createdAt: Date.now(),
    };
    await db.searchEngines.put(record);
    return record;
  },
  async update(
    id: string,
    patch: Partial<Pick<CustomSearchEngineRecord, 'name' | 'shortLabel' | 'urlTemplate'>>,
  ): Promise<void> {
    if (patch.urlTemplate !== undefined) {
      const validation = validateSearchUrlTemplate(patch.urlTemplate);
      if (!validation.valid) {
        throw new Error(validation.reason ?? 'Invalid search URL template.');
      }
    }
    await db.searchEngines.update(id, {
      ...patch,
      name: patch.name !== undefined ? patch.name.trim() : undefined,
      shortLabel: patch.shortLabel !== undefined ? patch.shortLabel.trim().slice(0, 14) : undefined,
      urlTemplate: patch.urlTemplate !== undefined ? patch.urlTemplate.trim() : undefined,
    });
  },
  async remove(id: string): Promise<void> {
    await db.searchEngines.delete(id);
  },
};

export const wallpaperRepo = {
  async list(): Promise<StoredWallpaperRecord[]> {
    return db.wallpapers.orderBy('createdAt').reverse().toArray();
  },
  async get(id: string): Promise<StoredWallpaperRecord | undefined> {
    return db.wallpapers.get(id);
  },
  async add(input: {
    name: string;
    mimeType: string;
    dataUrl: string;
    sizeBytes: number;
    sourceUrl?: string;
  }): Promise<StoredWallpaperRecord> {
    if (!input.dataUrl.startsWith('data:image/')) {
      throw new Error('Only image data URLs are allowed for local wallpapers.');
    }
    const record: StoredWallpaperRecord = {
      id: generateId('wp'),
      name: input.name.trim() || 'Local Wallpaper',
      mimeType: input.mimeType,
      dataUrl: input.dataUrl,
      sizeBytes: input.sizeBytes,
      sourceUrl: input.sourceUrl,
      createdAt: Date.now(),
    };
    await db.wallpapers.put(record);
    return record;
  },
  async findBySourceUrl(sourceUrl: string): Promise<StoredWallpaperRecord | undefined> {
    const all = await db.wallpapers.toArray();
    return all.find((w) => w.sourceUrl === sourceUrl);
  },
  async remove(id: string): Promise<void> {
    await db.wallpapers.delete(id);
  },
};

export const chromeBookmarksRepo = {
  async list(): Promise<ChromeBookmarkFolder[]> {
    return db.chromeBookmarks.orderBy('createdAt').toArray();
  },
  async replaceAll(folders: ChromeBookmarkFolder[]): Promise<void> {
    await db.transaction('rw', db.chromeBookmarks, async () => {
      await db.chromeBookmarks.clear();
      if (folders.length > 0) {
        await db.chromeBookmarks.bulkPut(folders);
      }
    });
  },
  async saveFolder(folder: ChromeBookmarkFolder): Promise<void> {
    await db.chromeBookmarks.put(folder);
  },
  async removeFolder(id: string): Promise<void> {
    await db.chromeBookmarks.delete(id);
  },
  async clear(): Promise<void> {
    await db.chromeBookmarks.clear();
  },
};

export const rssFeedsRepo = {
  async list(): Promise<RssFeedSource[]> {
    return db.rssFeeds.orderBy('createdAt').toArray();
  },
  async add(input: { name: string; url: string; category?: string }): Promise<RssFeedSource> {
    const trimmedUrl = input.url.trim();
    if (!isSafeHttpUrl(trimmedUrl)) {
      throw new Error('RSS feed URL must start with http:// or https://');
    }
    const item: RssFeedSource = {
      id: generateId('rss'),
      name: input.name.trim() || trimmedUrl,
      url: trimmedUrl,
      category: input.category?.trim() || 'Tech',
      enabled: true,
      createdAt: Date.now(),
    };
    await db.rssFeeds.put(item);
    return item;
  },
  async toggle(id: string): Promise<void> {
    const item = await db.rssFeeds.get(id);
    if (!item) return;
    await db.rssFeeds.update(id, { enabled: !item.enabled });
  },
  async remove(id: string): Promise<void> {
    await db.rssFeeds.delete(id);
  },
  async seedIfEmpty(defaults: RssFeedSource[]): Promise<RssFeedSource[]> {
    const count = await db.rssFeeds.count();
    if (count > 0) return this.list();
    await db.rssFeeds.bulkPut(defaults);
    return defaults;
  },
};

export const adhanAudioRepo = {
  async list(): Promise<StoredAudioRecord[]> {
    return db.adhanAudio.orderBy('createdAt').reverse().toArray();
  },
  async get(id: string): Promise<StoredAudioRecord | undefined> {
    return db.adhanAudio.get(id);
  },
  async add(input: {
    name: string;
    mimeType: string;
    dataUrl: string;
    sizeBytes: number;
  }): Promise<StoredAudioRecord> {
    if (!input.dataUrl.startsWith('data:audio/')) {
      throw new Error('Only audio data URLs are allowed for custom Adhan files.');
    }
    const record: StoredAudioRecord = {
      id: generateId('adhan'),
      name: input.name.trim() || 'Custom Adhan',
      mimeType: input.mimeType,
      dataUrl: input.dataUrl,
      sizeBytes: input.sizeBytes,
      createdAt: Date.now(),
    };
    await db.adhanAudio.put(record);
    return record;
  },
  async remove(id: string): Promise<void> {
    await db.adhanAudio.delete(id);
  },
};

export const preferencesRepo = {
  async get(): Promise<UserPreferences> {
    const prefs = await db.userPreferences.get('default');
    if (!prefs) return { ...DEFAULT_PREFERENCES, homepageSections: DEFAULT_HOMEPAGE_SECTIONS.map((s) => ({ ...s })) };
    let sections =
      Array.isArray(prefs.homepageSections) && prefs.homepageSections.length > 0
        ? [...prefs.homepageSections]
        : DEFAULT_HOMEPAGE_SECTIONS.map((s) => ({ ...s }));
    // Non-destructively merge any newly introduced homepage sections (e.g., prayer, dhikr)
    const existingIds = new Set(sections.map((s) => s.id));
    for (const defSec of DEFAULT_HOMEPAGE_SECTIONS) {
      if (!existingIds.has(defSec.id)) {
        const insertIdx = Math.min(2, sections.length);
        sections.splice(insertIdx, 0, { ...defSec });
      }
    }
    return {
      ...DEFAULT_PREFERENCES,
      ...prefs,
      homepageSections: sections,
    };
  },
  async update(patch: Partial<Omit<UserPreferences, 'id'>>): Promise<UserPreferences> {
    const current = await this.get();
    const next: UserPreferences = { ...current, ...patch, id: 'default' };
    await db.userPreferences.put(next);
    return next;
  },
};

export const cacheRepo = {
  async get<T>(key: string): Promise<{ data: T; fetchedAt: number; isStale: boolean } | null> {
    const entry = await db.cachedResponses.get(key);
    if (!entry) return null;
    const isStale = Date.now() - entry.fetchedAt > entry.ttlMs;
    return { data: entry.data as T, fetchedAt: entry.fetchedAt, isStale };
  },
  async set(key: string, data: unknown, ttlMs: number): Promise<void> {
    await db.cachedResponses.put({
      key,
      data,
      fetchedAt: Date.now(),
      ttlMs,
    });
    // Cap cachedResponses table at 150 entries to avoid unbounded IndexedDB growth
    const total = await db.cachedResponses.count();
    if (total > 150) {
      const oldest = await db.cachedResponses.orderBy('fetchedAt').limit(total - 150).toArray();
      await db.cachedResponses.bulkDelete(oldest.map((o) => o.key));
    }
  },
  async clearAll(): Promise<void> {
    await db.cachedResponses.clear();
  },
  async count(): Promise<number> {
    return db.cachedResponses.count();
  },
};

const SafeUrlSchema = z
  .string()
  .min(1)
  .refine((val) => val === '#' || isSafeHttpUrl(val), {
    message: 'URLs must use http:// or https://',
  });

const OptionalSafeUrlSchema = z
  .string()
  .optional()
  .refine((val) => val === undefined || val === '' || val === '#' || isSafeHttpUrl(val), {
    message: 'Optional URLs must use http:// or https://',
  });

const WorkspaceSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().default(''),
  icon: z.string().default('Layers'),
  layoutMode: z.enum(['grid', 'column', 'section']).default('grid'),
  createdAt: z.number(),
  updatedAt: z.number(),
});

const WidgetInstanceSchema = z.object({
  id: z.string().min(1),
  workspaceId: z.string().min(1),
  widgetId: z.string().min(1),
  title: z.string().optional(),
  order: z.number().int().min(0),
  size: z.object({
    w: z.union([z.literal(1), z.literal(2)]),
    h: z.union([z.literal(1), z.literal(2)]),
  }),
  hidden: z.boolean().default(false),
  locked: z.boolean().default(false),
  settings: z.record(z.string(), z.unknown()).default({}),
  createdAt: z.number(),
  updatedAt: z.number(),
});

const BookmarkSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  url: SafeUrlSchema,
  description: z.string().default(''),
  tags: z.array(z.string()).default([]),
  collectionId: z.string().optional(),
  createdAt: z.number(),
  updatedAt: z.number(),
});

const ReadLaterSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  url: SafeUrlSchema,
  category: z.enum(['Article', 'Docs', 'Video', 'Tool', 'Research']).default('Article'),
  note: z.string().default(''),
  read: z.boolean().default(false),
  createdAt: z.number(),
  updatedAt: z.number(),
});

const NoteSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  content: z.string().default(''),
  tags: z.array(z.string()).default([]),
  collectionId: z.string().optional(),
  pinned: z.boolean().default(false),
  createdAt: z.number(),
  updatedAt: z.number(),
});

const TaskSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  completed: z.boolean().default(false),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  workspaceId: z.string().optional(),
  createdAt: z.number(),
  updatedAt: z.number(),
});

const SnippetSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  language: z.string().min(1).default('typescript'),
  code: z.string().default(''),
  description: z.string().default(''),
  tags: z.array(z.string()).default([]),
  collectionId: z.string().optional(),
  createdAt: z.number(),
  updatedAt: z.number(),
});

const CollectionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().default(''),
  color: z.string().default('#3B82F6'),
  createdAt: z.number(),
});

const GoalSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  targetCount: z.number().int().min(1),
  currentCount: z.number().int().min(0),
  dateKey: z.string().min(1),
  completed: z.boolean().default(false),
  createdAt: z.number(),
});

const SavedRepositorySchema = z.object({
  id: z.string().min(1),
  fullName: z.string().min(1),
  name: z.string().min(1),
  owner: z.string().min(1),
  description: z.string().default(''),
  htmlUrl: SafeUrlSchema,
  language: z.string().default('Unknown'),
  stars: z.number().int().min(0).default(0),
  forks: z.number().int().min(0).default(0),
  topics: z.array(z.string()).default([]),
  savedAt: z.number(),
});

const SavedPackageSchema = z.object({
  id: z.string().min(1),
  ecosystem: z.enum(['npm', 'pypi']),
  name: z.string().min(1),
  version: z.string().default('0.0.0'),
  description: z.string().default(''),
  homepageUrl: OptionalSafeUrlSchema,
  repositoryUrl: OptionalSafeUrlSchema,
  savedAt: z.number(),
});

const KeyValuePairSchema = z.object({
  id: z.string().min(1),
  key: z.string(),
  value: z.string(),
  enabled: z.boolean().default(true),
});

const SavedApiRequestSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD']),
  url: SafeUrlSchema,
  headers: z.array(KeyValuePairSchema).default([]),
  params: z.array(KeyValuePairSchema).default([]),
  body: z.string().default(''),
  createdAt: z.number(),
  updatedAt: z.number(),
});

const ShortcutSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  url: SafeUrlSchema,
  icon: z.string().default('globe'),
  category: z
    .enum(['Code', 'Docs', 'Cloud', 'Design', 'Community', 'AI', 'General'])
    .default('General'),
  order: z.number().int().min(0).default(0),
  openInNewTab: z.boolean().default(true),
  favorite: z.boolean().default(false),
  createdAt: z.number(),
  updatedAt: z.number(),
});

const CustomSearchEngineSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  shortLabel: z.string().min(1),
  urlTemplate: z.string().refine((val) => validateSearchUrlTemplate(val).valid, {
    message: 'Custom search URL template must use HTTPS and include {query}.',
  }),
  order: z.number().int().min(0).default(0),
  createdAt: z.number(),
});

const HomepageSectionConfigSchema = z.object({
  id: z.enum(['hero', 'search', 'bookmarks-bar', 'dhikr', 'prayer', 'quick-access', 'quick-tools', 'widgets']),
  enabled: z.boolean(),
});

const ChromeBookmarkLinkSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  url: SafeUrlSchema,
});

const ChromeBookmarkFolderSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  color: z.string().optional(),
  isGroup: z.boolean().optional(),
  links: z.array(ChromeBookmarkLinkSchema).default([]),
  createdAt: z.number(),
});

const RssFeedSourceSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  url: SafeUrlSchema,
  category: z.string().default('Tech'),
  enabled: z.boolean().default(true),
  createdAt: z.number(),
});

const StoredWallpaperSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  mimeType: z.string().min(1),
  dataUrl: z.string().refine((v) => v.startsWith('data:image/'), {
    message: 'Wallpaper must be a valid image data URL.',
  }),
  sizeBytes: z.number().int().min(0),
  sourceUrl: z.string().optional(),
  createdAt: z.number(),
});

const StoredAudioSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  mimeType: z.string().min(1),
  dataUrl: z.string().refine((v) => v.startsWith('data:audio/'), {
    message: 'Adhan audio must be a valid audio data URL.',
  }),
  sizeBytes: z.number().int().min(0),
  createdAt: z.number(),
});

const UserPreferencesSchema = z.object({
  id: z.literal('default').default('default'),
  theme: z.enum(['dark-premium', 'midnight-blue', 'graphite', 'light']).default('dark-premium'),
  accentColor: z.string().default('#3B82F6'),
  cardOpacity: z.number().min(0.5).max(1).default(1),
  borderRadius: z.enum(['sharp', 'medium', 'rounded']).default('medium'),
  widgetSpacing: z.enum(['compact', 'comfortable', 'spacious']).default('comfortable'),
  density: z.enum(['compact', 'default']).default('default'),
  sidebarCollapsed: z.boolean().default(false),
  defaultLanguageFilter: z.string().default('TypeScript'),
  weatherCity: z.string().default('San Francisco'),
  weatherLat: z.number().default(37.7749),
  weatherLon: z.number().default(-122.4194),
  showWelcomeBanner: z.boolean().default(true),
  language: z.enum(['en', 'ar']).optional(),
  displayName: z.string().optional(),
  backgroundPreset: z.enum(['aurora', 'horizon', 'grid', 'minimal']).optional(),
  wallpaperMode: z.enum(['preset', 'remote', 'local']).optional(),
  wallpaperUrl: z
    .string()
    .optional()
    .refine((v) => !v || validateWallpaperUrl(v).valid, {
      message: 'Wallpaper URL must use HTTPS.',
    }),
  wallpaperId: z.string().optional(),
  wallpaperBlur: z.number().min(0).max(24).optional(),
  wallpaperDim: z.number().min(0).max(85).optional(),
  wallpaperDailyRotate: z.boolean().optional(),
  wallpaperDailySeed: z.string().optional(),
  defaultSearchEngineId: z.string().optional(),
  searchOpenInNewTab: z.boolean().optional(),
  visibleShortcutsLimit: z.number().int().min(4).max(48).optional(),
  shortcutsCollapsed: z.boolean().optional(),
  shortcutOpenInNewTab: z.boolean().optional(),
  showClockSeconds: z.boolean().optional(),
  clockFormat24h: z.boolean().optional(),
  homepageSections: z.array(HomepageSectionConfigSchema).optional(),
  prayerEnabled: z.boolean().optional(),
  prayerShowCountdown: z.boolean().optional(),
  prayerShowNextTime: z.boolean().optional(),
  prayerShowAllTimes: z.boolean().optional(),
  prayerLocationMode: z.enum(['manual', 'auto']).optional(),
  prayerCountry: z.string().optional(),
  prayerCity: z.string().optional(),
  prayerLat: z.number().optional(),
  prayerLon: z.number().optional(),
  prayerMethod: z.number().int().min(0).max(23).optional(),
  prayerSchool: z.union([z.literal(0), z.literal(1)]).optional(),
  adhanEnabled: z.boolean().optional(),
  adhanVoice: z.enum(['makkah', 'madinah', 'alafasy', 'turkey', 'nafees', 'zahrani', 'chime', 'custom']).optional(),
  adhanCustomAudioId: z.string().optional(),
  adhanVolume: z.number().min(0).max(1).optional(),
  dhikrEnabled: z.boolean().optional(),
  dhikrMode: z.enum(['both', 'quran', 'dhikr', 'custom']).optional(),
  dhikrCustomText: z.string().optional(),
  dhikrCustomSource: z.string().optional(),
  uiStyle: z
    .enum(['glass', 'blur', 'paper', 'neumorphic', 'candy', 'flat', 'brutal', 'minimal'])
    .optional(),
  uiBlur: z.number().min(0).max(40).optional(),
  uiFontScale: z.enum(['sm', 'md', 'lg']).optional(),
  quranReciter: z.string().optional(),
  quranMode: z.enum(['surah', 'page', 'juz']).optional(),
  quranNumber: z.number().int().min(1).max(604).optional(),
  githubUsername: z.string().max(64).optional(),
  startupSoundMode: z.enum(['off', 'chime', 'ayah']).optional(),
  startupSoundAyah: z.string().max(16).optional(),
  startupSoundVolume: z.number().min(0).max(1).optional(),
  activityWatchEnabled: z.boolean().optional(),
  activityWatchUrl: z.string().max(200).optional(),
  activityWatchSyncPomodoro: z.boolean().optional(),
  bookmarksBarCompact: z.boolean().optional(),
});

const BackupSchema = z.object({
  schemaVersion: z.number().int().min(1).max(DB_SCHEMA_VERSION),
  exportedAt: z.string().min(1),
  appName: z.literal('DevSpace'),
  data: z.object({
    workspaces: z.array(WorkspaceSchema).min(1, 'Backup must include at least one workspace'),
    widgetInstances: z.array(WidgetInstanceSchema),
    bookmarks: z.array(BookmarkSchema),
    notes: z.array(NoteSchema),
    tasks: z.array(TaskSchema),
    snippets: z.array(SnippetSchema),
    collections: z.array(CollectionSchema).default([]),
    goals: z.array(GoalSchema).default([]),
    savedRepositories: z.array(SavedRepositorySchema).default([]),
    savedPackages: z.array(SavedPackageSchema).default([]),
    apiRequests: z.array(SavedApiRequestSchema).default([]),
    shortcuts: z.array(ShortcutSchema).default([]),
    searchEngines: z.array(CustomSearchEngineSchema).default([]),
    wallpapers: z.array(StoredWallpaperSchema).default([]),
    adhanAudio: z.array(StoredAudioSchema).default([]),
    readLater: z.array(ReadLaterSchema).default([]),
    chromeBookmarks: z.array(ChromeBookmarkFolderSchema).default([]),
    rssFeeds: z.array(RssFeedSourceSchema).default([]),
    userPreferences: UserPreferencesSchema.optional(),
  }),
});

export type DevSpaceBackup = z.infer<typeof BackupSchema>;

/**
 * Migrates older backup payloads (v1 / v2) into the current v3 structure
 * prior to strict schema validation.
 */
export function migrateBackupPayload(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object') return raw;
  const candidate = raw as Record<string, unknown>;
  const version = typeof candidate.schemaVersion === 'number' ? candidate.schemaVersion : 0;
  if (version < 1 || version > DB_SCHEMA_VERSION) {
    return raw;
  }

  const rawData =
    candidate.data && typeof candidate.data === 'object'
      ? ({ ...(candidate.data as Record<string, unknown>) })
      : {};

  const now = Date.now();

  // v1 -> v2: added goals table and optional collections/savedRepositories/savedPackages/apiRequests
  if (version < 2) {
    if (!Array.isArray(rawData.goals)) rawData.goals = [];
    if (!Array.isArray(rawData.collections)) rawData.collections = [];
    if (!Array.isArray(rawData.savedRepositories)) rawData.savedRepositories = [];
    if (!Array.isArray(rawData.savedPackages)) rawData.savedPackages = [];
    if (!Array.isArray(rawData.apiRequests)) rawData.apiRequests = [];
  }

  // v2 -> v3: workspaces index requires createdAt, preferences support showWelcomeBanner/density
  if (version < 3) {
    if (Array.isArray(rawData.workspaces)) {
      rawData.workspaces = rawData.workspaces.map((ws) => {
        if (!ws || typeof ws !== 'object') return ws;
        const w = ws as Record<string, unknown>;
        const updatedAt = typeof w.updatedAt === 'number' ? w.updatedAt : now;
        const createdAt = typeof w.createdAt === 'number' ? w.createdAt : updatedAt;
        return { ...w, createdAt, updatedAt };
      });
    }
    if (rawData.userPreferences && typeof rawData.userPreferences === 'object') {
      const prefs = rawData.userPreferences as Record<string, unknown>;
      rawData.userPreferences = {
        ...DEFAULT_PREFERENCES,
        ...prefs,
        id: 'default',
      };
    }
  }

  // v3 -> v4: start page shortcuts and custom search engines
  if (version < 4) {
    if (!Array.isArray(rawData.shortcuts)) rawData.shortcuts = [];
    if (!Array.isArray(rawData.searchEngines)) rawData.searchEngines = [];
    if (rawData.userPreferences && typeof rawData.userPreferences === 'object') {
      const prefs = rawData.userPreferences as Record<string, unknown>;
      rawData.userPreferences = {
        ...DEFAULT_PREFERENCES,
        ...prefs,
        id: 'default',
      };
    }
  }

  // v4 -> v5: local wallpapers table and language preference
  if (version < 5) {
    if (!Array.isArray(rawData.wallpapers)) rawData.wallpapers = [];
  }

  // v5 -> v6: custom Adhan audio table, prayer times & dhikr preferences
  if (version < 6) {
    if (!Array.isArray(rawData.adhanAudio)) rawData.adhanAudio = [];
  }

  // v6 -> v7: Read Later quick reading list table
  if (version < 7) {
    if (!Array.isArray(rawData.readLater)) rawData.readLater = [];
  }

  // v7 -> v8: Chrome bookmarks bar folders & custom RSS feeds
  if (version < 8) {
    if (!Array.isArray(rawData.chromeBookmarks)) rawData.chromeBookmarks = [];
    if (!Array.isArray(rawData.rssFeeds)) rawData.rssFeeds = [];
  }

  return {
    ...candidate,
    schemaVersion: DB_SCHEMA_VERSION,
    data: rawData,
  };
}

export const backupRepo = {
  async exportBackup(): Promise<DevSpaceBackup> {
    const [
      workspaces,
      widgetInstances,
      bookmarks,
      notes,
      tasks,
      snippets,
      collections,
      goals,
      savedRepositories,
      savedPackages,
      apiRequests,
      shortcuts,
      searchEngines,
      wallpapers,
      adhanAudio,
      readLater,
      chromeBookmarks,
      rssFeeds,
      userPreferences,
    ] = await Promise.all([
      db.workspaces.toArray(),
      db.widgetInstances.toArray(),
      db.bookmarks.toArray(),
      db.notes.toArray(),
      db.tasks.toArray(),
      db.snippets.toArray(),
      db.collections.toArray(),
      db.goals.toArray(),
      db.savedRepositories.toArray(),
      db.savedPackages.toArray(),
      db.apiRequests.toArray(),
      db.shortcuts.orderBy('order').toArray(),
      db.searchEngines.orderBy('order').toArray(),
      db.wallpapers.orderBy('createdAt').reverse().toArray(),
      db.adhanAudio.orderBy('createdAt').reverse().toArray(),
      db.readLater.orderBy('createdAt').reverse().toArray(),
      db.chromeBookmarks.orderBy('createdAt').toArray(),
      db.rssFeeds.orderBy('createdAt').toArray(),
      preferencesRepo.get(),
    ]);

    return {
      schemaVersion: DB_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      appName: 'DevSpace',
      data: {
        workspaces,
        widgetInstances,
        bookmarks,
        notes,
        tasks,
        snippets,
        collections,
        goals,
        savedRepositories,
        savedPackages,
        apiRequests,
        shortcuts,
        searchEngines,
        wallpapers,
        adhanAudio,
        readLater,
        chromeBookmarks,
        rssFeeds,
        userPreferences,
      },
    };
  },

  validateBackupJson(rawText: string): { valid: true; backup: DevSpaceBackup } | { valid: false; error: string } {
    try {
      const parsedJson: unknown = JSON.parse(rawText);
      if (parsedJson && typeof parsedJson === 'object') {
        const sv = (parsedJson as Record<string, unknown>).schemaVersion;
        if (typeof sv === 'number' && sv > DB_SCHEMA_VERSION) {
          return {
            valid: false,
            error: `Backup schema version ${sv} is newer than supported version ${DB_SCHEMA_VERSION}. Please update DevSpace before restoring.`,
          };
        }
      }

      const migrated = migrateBackupPayload(parsedJson);
      const result = BackupSchema.safeParse(migrated);
      if (!result.success) {
        const issue = result.error.issues[0];
        const path = issue?.path?.length ? ` (${issue.path.join('.')})` : '';
        return {
          valid: false,
          error: `Backup validation failed${path}: ${issue?.message ?? 'Invalid schema'}`,
        };
      }
      return { valid: true, backup: result.data };
    } catch {
      return { valid: false, error: 'File is not valid JSON.' };
    }
  },

  async restoreBackup(backup: DevSpaceBackup): Promise<void> {
    const validWorkspaceIds = new Set(backup.data.workspaces.map((w) => w.id));
    const filteredWidgets = backup.data.widgetInstances.filter((wi) =>
      validWorkspaceIds.has(wi.workspaceId),
    );
    const sanitizedTasks = backup.data.tasks.map((t) =>
      t.workspaceId && !validWorkspaceIds.has(t.workspaceId)
        ? { ...t, workspaceId: undefined }
        : t,
    );
    const normalizedPrefs: UserPreferences = backup.data.userPreferences ?? {
      ...DEFAULT_PREFERENCES,
    };

    await db.transaction(
      'rw',
      [
        db.workspaces,
        db.widgetInstances,
        db.bookmarks,
        db.notes,
        db.tasks,
        db.snippets,
        db.collections,
        db.goals,
        db.savedRepositories,
        db.savedPackages,
        db.apiRequests,
        db.shortcuts,
        db.searchEngines,
        db.wallpapers,
        db.adhanAudio,
        db.readLater,
        db.chromeBookmarks,
        db.rssFeeds,
        db.userPreferences,
        db.cachedResponses,
      ],
      async () => {
        await Promise.all([
          db.workspaces.clear(),
          db.widgetInstances.clear(),
          db.bookmarks.clear(),
          db.notes.clear(),
          db.tasks.clear(),
          db.snippets.clear(),
          db.collections.clear(),
          db.goals.clear(),
          db.savedRepositories.clear(),
          db.savedPackages.clear(),
          db.apiRequests.clear(),
          db.shortcuts.clear(),
          db.searchEngines.clear(),
          db.wallpapers.clear(),
          db.adhanAudio.clear(),
          db.readLater.clear(),
          db.chromeBookmarks.clear(),
          db.rssFeeds.clear(),
          db.userPreferences.clear(),
          db.cachedResponses.clear(),
        ]);

        if (backup.data.workspaces.length) await db.workspaces.bulkPut(backup.data.workspaces);
        if (filteredWidgets.length) await db.widgetInstances.bulkPut(filteredWidgets);
        if (backup.data.bookmarks.length) await db.bookmarks.bulkPut(backup.data.bookmarks as BookmarkItem[]);
        if (backup.data.notes.length) await db.notes.bulkPut(backup.data.notes as NoteItem[]);
        if (sanitizedTasks.length) await db.tasks.bulkPut(sanitizedTasks as TaskItem[]);
        if (backup.data.snippets.length) await db.snippets.bulkPut(backup.data.snippets as SnippetItem[]);
        if (backup.data.collections.length) await db.collections.bulkPut(backup.data.collections as CollectionItem[]);
        if (backup.data.goals.length) await db.goals.bulkPut(backup.data.goals as GoalItem[]);
        if (backup.data.savedRepositories.length)
          await db.savedRepositories.bulkPut(backup.data.savedRepositories as SavedRepository[]);
        if (backup.data.savedPackages.length) await db.savedPackages.bulkPut(backup.data.savedPackages as SavedPackage[]);
        if (backup.data.apiRequests.length) await db.apiRequests.bulkPut(backup.data.apiRequests as SavedApiRequest[]);
        if (backup.data.shortcuts.length) await db.shortcuts.bulkPut(backup.data.shortcuts as ShortcutItem[]);
        if (backup.data.searchEngines.length)
          await db.searchEngines.bulkPut(backup.data.searchEngines as CustomSearchEngineRecord[]);
        if (backup.data.wallpapers.length)
          await db.wallpapers.bulkPut(backup.data.wallpapers as StoredWallpaperRecord[]);
        if (backup.data.adhanAudio.length)
          await db.adhanAudio.bulkPut(backup.data.adhanAudio as StoredAudioRecord[]);
        if (backup.data.readLater?.length)
          await db.readLater.bulkPut(backup.data.readLater as ReadLaterItem[]);
        if (backup.data.chromeBookmarks?.length)
          await db.chromeBookmarks.bulkPut(backup.data.chromeBookmarks as ChromeBookmarkFolder[]);
        if (backup.data.rssFeeds?.length)
          await db.rssFeeds.bulkPut(backup.data.rssFeeds as RssFeedSource[]);
        await db.userPreferences.put({
          ...DEFAULT_PREFERENCES,
          ...normalizedPrefs,
          id: 'default',
        });
      },
    );
  },

  async clearAllLocalData(reseedDefaults = true): Promise<void> {
    await db.transaction(
      'rw',
      [
        db.workspaces,
        db.widgetInstances,
        db.bookmarks,
        db.notes,
        db.tasks,
        db.snippets,
        db.collections,
        db.goals,
        db.savedRepositories,
        db.savedPackages,
        db.apiRequests,
        db.shortcuts,
        db.searchEngines,
        db.wallpapers,
        db.adhanAudio,
        db.readLater,
        db.chromeBookmarks,
        db.rssFeeds,
        db.userPreferences,
        db.cachedResponses,
      ],
      async () => {
        await Promise.all([
          db.workspaces.clear(),
          db.widgetInstances.clear(),
          db.bookmarks.clear(),
          db.notes.clear(),
          db.tasks.clear(),
          db.snippets.clear(),
          db.collections.clear(),
          db.goals.clear(),
          db.savedRepositories.clear(),
          db.savedPackages.clear(),
          db.apiRequests.clear(),
          db.shortcuts.clear(),
          db.searchEngines.clear(),
          db.wallpapers.clear(),
          db.adhanAudio.clear(),
          db.readLater.clear(),
          db.chromeBookmarks.clear(),
          db.rssFeeds.clear(),
          db.userPreferences.clear(),
          db.cachedResponses.clear(),
        ]);
      },
    );
    if (reseedDefaults) {
      await ensureSeededDatabase();
    }
  },
};
