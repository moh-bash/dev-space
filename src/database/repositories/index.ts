import { z } from 'zod';
import { db, DB_SCHEMA_VERSION } from '../db';
import { DEFAULT_DEVELOPMENT_WIDGETS, DEFAULT_PREFERENCES, ensureSeededDatabase } from '../seed';
import { generateId } from '@/src/lib/security';
import type {
  BookmarkItem,
  CollectionItem,
  GoalItem,
  NoteItem,
  SavedApiRequest,
  SavedPackage,
  SavedRepository,
  SnippetItem,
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
    await db.transaction('rw', db.workspaces, db.widgetInstances, async () => {
      await db.widgetInstances.where('workspaceId').equals(id).delete();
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
    await db.collections.delete(id);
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

export const preferencesRepo = {
  async get(): Promise<UserPreferences> {
    const prefs = await db.userPreferences.get('default');
    return prefs ?? DEFAULT_PREFERENCES;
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

const BackupSchema = z.object({
  schemaVersion: z.number().int().min(1),
  exportedAt: z.string(),
  appName: z.literal('DevSpace'),
  data: z.object({
    workspaces: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        description: z.string(),
        icon: z.string(),
        layoutMode: z.enum(['grid', 'column', 'section']),
        createdAt: z.number(),
        updatedAt: z.number(),
      }),
    ),
    widgetInstances: z.array(
      z.object({
        id: z.string(),
        workspaceId: z.string(),
        widgetId: z.string(),
        title: z.string().optional(),
        order: z.number(),
        size: z.object({
          w: z.union([z.literal(1), z.literal(2)]),
          h: z.union([z.literal(1), z.literal(2)]),
        }),
        hidden: z.boolean(),
        locked: z.boolean(),
        settings: z.record(z.string(), z.unknown()),
        createdAt: z.number(),
        updatedAt: z.number(),
      }),
    ),
    bookmarks: z.array(z.any()),
    notes: z.array(z.any()),
    tasks: z.array(z.any()),
    snippets: z.array(z.any()),
    collections: z.array(z.any()).optional().default([]),
    goals: z.array(z.any()).optional().default([]),
    savedRepositories: z.array(z.any()).optional().default([]),
    savedPackages: z.array(z.any()).optional().default([]),
    apiRequests: z.array(z.any()).optional().default([]),
    userPreferences: z
      .object({
        id: z.literal('default'),
        theme: z.enum(['dark-premium', 'midnight-blue', 'graphite', 'light']),
        accentColor: z.string(),
        cardOpacity: z.number(),
        borderRadius: z.enum(['sharp', 'medium', 'rounded']),
        widgetSpacing: z.enum(['compact', 'comfortable', 'spacious']),
        density: z.enum(['compact', 'default']),
        sidebarCollapsed: z.boolean(),
        defaultLanguageFilter: z.string(),
        weatherCity: z.string(),
        weatherLat: z.number(),
        weatherLon: z.number(),
        showWelcomeBanner: z.boolean().optional().default(true),
      })
      .optional(),
  }),
});

export type DevSpaceBackup = z.infer<typeof BackupSchema>;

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
        userPreferences,
      },
    };
  },

  validateBackupJson(rawText: string): { valid: true; backup: DevSpaceBackup } | { valid: false; error: string } {
    try {
      const parsedJson = JSON.parse(rawText);
      const result = BackupSchema.safeParse(parsedJson);
      if (!result.success) {
        return {
          valid: false,
          error: `Backup validation failed: ${result.error.issues[0]?.message ?? 'Invalid schema'}`,
        };
      }
      return { valid: true, backup: result.data };
    } catch {
      return { valid: false, error: 'File is not valid JSON.' };
    }
  },

  async restoreBackup(backup: DevSpaceBackup): Promise<void> {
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
        db.userPreferences,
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
        ]);

        if (backup.data.workspaces.length) await db.workspaces.bulkPut(backup.data.workspaces);
        if (backup.data.widgetInstances.length) await db.widgetInstances.bulkPut(backup.data.widgetInstances);
        if (backup.data.bookmarks.length) await db.bookmarks.bulkPut(backup.data.bookmarks as BookmarkItem[]);
        if (backup.data.notes.length) await db.notes.bulkPut(backup.data.notes as NoteItem[]);
        if (backup.data.tasks.length) await db.tasks.bulkPut(backup.data.tasks as TaskItem[]);
        if (backup.data.snippets.length) await db.snippets.bulkPut(backup.data.snippets as SnippetItem[]);
        if (backup.data.collections.length) await db.collections.bulkPut(backup.data.collections as CollectionItem[]);
        if (backup.data.goals.length) await db.goals.bulkPut(backup.data.goals as GoalItem[]);
        if (backup.data.savedRepositories.length)
          await db.savedRepositories.bulkPut(backup.data.savedRepositories as SavedRepository[]);
        if (backup.data.savedPackages.length) await db.savedPackages.bulkPut(backup.data.savedPackages as SavedPackage[]);
        if (backup.data.apiRequests.length) await db.apiRequests.bulkPut(backup.data.apiRequests as SavedApiRequest[]);
        if (backup.data.userPreferences) {
          await db.userPreferences.put(backup.data.userPreferences);
        }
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
