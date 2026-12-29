import Dexie, { type Table } from 'dexie';
import type {
  BookmarkItem,
  CachedResponse,
  ChromeBookmarkFolder,
  CollectionItem,
  CustomSearchEngineRecord,
  GoalItem,
  NoteItem,
  ReadLaterItem,
  RssFeedSource,
  SavedApiRequest,
  SavedPackage,
  SavedRepository,
  ShortcutItem,
  SnippetItem,
  StoredAudioRecord,
  StoredWallpaperRecord,
  TaskItem,
  UserPreferences,
  WidgetInstance,
  Workspace,
} from '@/src/types';

export const DB_NAME = 'devspace-local-db';
export const DB_SCHEMA_VERSION = 8;

export class DevSpaceDatabase extends Dexie {
  workspaces!: Table<Workspace, string>;
  widgetInstances!: Table<WidgetInstance, string>;
  bookmarks!: Table<BookmarkItem, string>;
  notes!: Table<NoteItem, string>;
  tasks!: Table<TaskItem, string>;
  snippets!: Table<SnippetItem, string>;
  collections!: Table<CollectionItem, string>;
  savedRepositories!: Table<SavedRepository, string>;
  savedPackages!: Table<SavedPackage, string>;
  apiRequests!: Table<SavedApiRequest, string>;
  userPreferences!: Table<UserPreferences, string>;
  cachedResponses!: Table<CachedResponse, string>;
  goals!: Table<GoalItem, string>;
  shortcuts!: Table<ShortcutItem, string>;
  searchEngines!: Table<CustomSearchEngineRecord, string>;
  wallpapers!: Table<StoredWallpaperRecord, string>;
  adhanAudio!: Table<StoredAudioRecord, string>;
  readLater!: Table<ReadLaterItem, string>;
  chromeBookmarks!: Table<ChromeBookmarkFolder, string>;
  rssFeeds!: Table<RssFeedSource, string>;

  constructor() {
    super(DB_NAME);

    this.version(1).stores({
      workspaces: 'id, name, updatedAt',
      widgetInstances: 'id, workspaceId, widgetId, order',
      bookmarks: 'id, title, collectionId, updatedAt, *tags',
      notes: 'id, title, collectionId, pinned, updatedAt, *tags',
      tasks: 'id, completed, priority, workspaceId, createdAt',
      snippets: 'id, title, language, collectionId, updatedAt, *tags',
      collections: 'id, name, createdAt',
      savedRepositories: 'id, fullName, language, savedAt',
      savedPackages: 'id, ecosystem, name, savedAt',
      apiRequests: 'id, name, method, updatedAt',
      userPreferences: 'id',
      cachedResponses: 'key, fetchedAt',
    });

    this.version(2).stores({
      workspaces: 'id, name, updatedAt',
      widgetInstances: 'id, workspaceId, widgetId, order',
      bookmarks: 'id, title, collectionId, updatedAt, *tags',
      notes: 'id, title, collectionId, pinned, updatedAt, *tags',
      tasks: 'id, completed, priority, workspaceId, createdAt',
      snippets: 'id, title, language, collectionId, updatedAt, *tags',
      collections: 'id, name, createdAt',
      savedRepositories: 'id, fullName, language, savedAt',
      savedPackages: 'id, ecosystem, name, savedAt',
      apiRequests: 'id, name, method, updatedAt',
      userPreferences: 'id',
      cachedResponses: 'key, fetchedAt',
      goals: 'id, dateKey, completed, createdAt',
    });

    this.version(3).stores({
      workspaces: 'id, name, createdAt, updatedAt',
      widgetInstances: 'id, workspaceId, widgetId, order',
      bookmarks: 'id, title, collectionId, updatedAt, *tags',
      notes: 'id, title, collectionId, pinned, updatedAt, *tags',
      tasks: 'id, completed, priority, workspaceId, createdAt',
      snippets: 'id, title, language, collectionId, updatedAt, *tags',
      collections: 'id, name, createdAt',
      savedRepositories: 'id, fullName, language, savedAt',
      savedPackages: 'id, ecosystem, name, savedAt',
      apiRequests: 'id, name, method, updatedAt',
      userPreferences: 'id',
      cachedResponses: 'key, fetchedAt',
      goals: 'id, dateKey, completed, createdAt',
    });

    this.version(4).stores({
      workspaces: 'id, name, createdAt, updatedAt',
      widgetInstances: 'id, workspaceId, widgetId, order',
      bookmarks: 'id, title, collectionId, updatedAt, *tags',
      notes: 'id, title, collectionId, pinned, updatedAt, *tags',
      tasks: 'id, completed, priority, workspaceId, createdAt',
      snippets: 'id, title, language, collectionId, updatedAt, *tags',
      collections: 'id, name, createdAt',
      savedRepositories: 'id, fullName, language, savedAt',
      savedPackages: 'id, ecosystem, name, savedAt',
      apiRequests: 'id, name, method, updatedAt',
      userPreferences: 'id',
      cachedResponses: 'key, fetchedAt',
      goals: 'id, dateKey, completed, createdAt',
      shortcuts: 'id, category, order, favorite, updatedAt',
      searchEngines: 'id, name, order, createdAt',
    });

    this.version(5).stores({
      workspaces: 'id, name, createdAt, updatedAt',
      widgetInstances: 'id, workspaceId, widgetId, order',
      bookmarks: 'id, title, collectionId, updatedAt, *tags',
      notes: 'id, title, collectionId, pinned, updatedAt, *tags',
      tasks: 'id, completed, priority, workspaceId, createdAt',
      snippets: 'id, title, language, collectionId, updatedAt, *tags',
      collections: 'id, name, createdAt',
      savedRepositories: 'id, fullName, language, savedAt',
      savedPackages: 'id, ecosystem, name, savedAt',
      apiRequests: 'id, name, method, updatedAt',
      userPreferences: 'id',
      cachedResponses: 'key, fetchedAt',
      goals: 'id, dateKey, completed, createdAt',
      shortcuts: 'id, category, order, favorite, updatedAt',
      searchEngines: 'id, name, order, createdAt',
      wallpapers: 'id, name, createdAt',
    });

    this.version(6).stores({
      workspaces: 'id, name, createdAt, updatedAt',
      widgetInstances: 'id, workspaceId, widgetId, order',
      bookmarks: 'id, title, collectionId, updatedAt, *tags',
      notes: 'id, title, collectionId, pinned, updatedAt, *tags',
      tasks: 'id, completed, priority, workspaceId, createdAt',
      snippets: 'id, title, language, collectionId, updatedAt, *tags',
      collections: 'id, name, createdAt',
      savedRepositories: 'id, fullName, language, savedAt',
      savedPackages: 'id, ecosystem, name, savedAt',
      apiRequests: 'id, name, method, updatedAt',
      userPreferences: 'id',
      cachedResponses: 'key, fetchedAt',
      goals: 'id, dateKey, completed, createdAt',
      shortcuts: 'id, category, order, favorite, updatedAt',
      searchEngines: 'id, name, order, createdAt',
      wallpapers: 'id, name, createdAt',
      adhanAudio: 'id, name, createdAt',
    });

    this.version(7).stores({
      workspaces: 'id, name, createdAt, updatedAt',
      widgetInstances: 'id, workspaceId, widgetId, order',
      bookmarks: 'id, title, collectionId, updatedAt, *tags',
      notes: 'id, title, collectionId, pinned, updatedAt, *tags',
      tasks: 'id, completed, priority, workspaceId, createdAt',
      snippets: 'id, title, language, collectionId, updatedAt, *tags',
      collections: 'id, name, createdAt',
      savedRepositories: 'id, fullName, language, savedAt',
      savedPackages: 'id, ecosystem, name, savedAt',
      apiRequests: 'id, name, method, updatedAt',
      userPreferences: 'id',
      cachedResponses: 'key, fetchedAt',
      goals: 'id, dateKey, completed, createdAt',
      shortcuts: 'id, category, order, favorite, updatedAt',
      searchEngines: 'id, name, order, createdAt',
      wallpapers: 'id, name, createdAt',
      adhanAudio: 'id, name, createdAt',
      readLater: 'id, category, read, createdAt, updatedAt',
    });

    this.version(8).stores({
      workspaces: 'id, name, createdAt, updatedAt',
      widgetInstances: 'id, workspaceId, widgetId, order',
      bookmarks: 'id, title, collectionId, updatedAt, *tags',
      notes: 'id, title, collectionId, pinned, updatedAt, *tags',
      tasks: 'id, completed, priority, workspaceId, createdAt',
      snippets: 'id, title, language, collectionId, updatedAt, *tags',
      collections: 'id, name, createdAt',
      savedRepositories: 'id, fullName, language, savedAt',
      savedPackages: 'id, ecosystem, name, savedAt',
      apiRequests: 'id, name, method, updatedAt',
      userPreferences: 'id',
      cachedResponses: 'key, fetchedAt',
      goals: 'id, dateKey, completed, createdAt',
      shortcuts: 'id, category, order, favorite, updatedAt',
      searchEngines: 'id, name, order, createdAt',
      wallpapers: 'id, name, createdAt',
      adhanAudio: 'id, name, createdAt',
      readLater: 'id, category, read, createdAt, updatedAt',
      chromeBookmarks: 'id, name, isGroup, createdAt',
      rssFeeds: 'id, name, category, enabled, createdAt',
    });
  }
}

export const db = new DevSpaceDatabase();

export async function verifyDatabaseAvailable(): Promise<void> {
  if (typeof indexedDB === 'undefined') {
    throw new Error(
      'IndexedDB is not available in this browser context. Disable private-browsing storage blocks to persist DevSpace data.',
    );
  }
  await db.open();
}
