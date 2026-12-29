import { beforeEach, describe, expect, it } from 'vitest';
import {
  adhanAudioRepo,
  backupRepo,
  cacheRepo,
  noteRepo,
  preferencesRepo,
  readLaterRepo,
  rssFeedsRepo,
  searchEngineRepo,
  shortcutRepo,
  wallpaperRepo,
  workspaceRepo,
} from '@/src/database/repositories';
import { DB_SCHEMA_VERSION } from '@/src/database/db';

const SAMPLE_DATA_URL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

describe('Backup Validation & Versioned Migrations', () => {
  beforeEach(async () => {
    await backupRepo.clearAllLocalData(true);
  });

  it('exports valid JSON backup including shortcuts, search engines & local wallpapers, restores data, and clears stale cache', async () => {
    await noteRepo.create({ title: 'Backup Sentinel', content: 'Must survive restore' });
    await shortcutRepo.create({
      name: 'Custom Docs',
      url: 'https://example.com/docs',
      category: 'Docs',
    });
    await searchEngineRepo.create({
      name: 'Kagi',
      urlTemplate: 'https://kagi.com/search?q={query}',
    });
    await wallpaperRepo.add({
      name: 'Local Desk',
      dataUrl: SAMPLE_DATA_URL,
      mimeType: 'image/png',
      sizeBytes: 120,
    });
    await adhanAudioRepo.add({
      name: 'My Adhan',
      dataUrl: 'data:audio/mpeg;base64,SUQz',
      mimeType: 'audio/mpeg',
      sizeBytes: 256,
    });
    await readLaterRepo.create({
      title: 'Offline-first patterns',
      url: 'https://example.com/offline-first',
      category: 'Article',
    });
    await rssFeedsRepo.add({
      name: 'HN',
      url: 'https://hnrss.org/frontpage',
      category: 'Tech',
    });
    await cacheRepo.set('stale:key', { ok: true }, 60_000);
    const exported = await backupRepo.exportBackup();
    const raw = JSON.stringify(exported);

    const validated = backupRepo.validateBackupJson(raw);
    expect(validated.valid).toBe(true);

    await backupRepo.clearAllLocalData(false);
    expect((await noteRepo.list()).length).toBe(0);
    expect((await shortcutRepo.list()).length).toBe(0);
    expect((await searchEngineRepo.list()).length).toBe(0);
    expect((await wallpaperRepo.list()).length).toBe(0);
    expect((await adhanAudioRepo.list()).length).toBe(0);
    expect((await readLaterRepo.list()).length).toBe(0);
    expect((await rssFeedsRepo.list()).length).toBe(0);

    await cacheRepo.set('pre-restore:key', { old: true }, 60_000);
    if (validated.valid) {
      await backupRepo.restoreBackup(validated.backup);
    }
    const restoredNotes = await noteRepo.list();
    expect(restoredNotes.some((n) => n.title === 'Backup Sentinel')).toBe(true);
    expect((await shortcutRepo.list()).some((s) => s.name === 'Custom Docs')).toBe(true);
    expect((await searchEngineRepo.list()).some((e) => e.name === 'Kagi')).toBe(true);
    expect((await wallpaperRepo.list()).some((w) => w.name === 'Local Desk')).toBe(true);
    expect((await adhanAudioRepo.list()).some((a) => a.name === 'My Adhan')).toBe(true);
    expect((await readLaterRepo.list()).some((r) => r.title === 'Offline-first patterns')).toBe(true);
    expect((await rssFeedsRepo.list()).some((f) => f.name === 'HN')).toBe(true);
    expect(await cacheRepo.count()).toBe(0);
  });

  it('migrates v1 backup payloads cleanly to current v5 schema', async () => {
    const v1Payload = {
      schemaVersion: 1,
      exportedAt: '2025-01-01T00:00:00.000Z',
      appName: 'DevSpace',
      data: {
        workspaces: [
          {
            id: 'ws_legacy',
            name: 'Legacy Workspace',
            description: 'From v1',
            icon: 'Code2',
            layoutMode: 'grid',
            updatedAt: 1700000000000,
          },
        ],
        widgetInstances: [],
        bookmarks: [
          {
            id: 'bm_legacy',
            title: 'MDN',
            url: 'https://developer.mozilla.org',
            description: 'Docs',
            tags: ['web'],
            createdAt: 1700000000000,
            updatedAt: 1700000000000,
          },
        ],
        notes: [],
        tasks: [],
        snippets: [],
        userPreferences: {
          id: 'default',
          theme: 'graphite',
          accentColor: '#3B82F6',
          cardOpacity: 1,
          borderRadius: 'medium',
          widgetSpacing: 'comfortable',
          density: 'default',
          sidebarCollapsed: false,
          defaultLanguageFilter: 'TypeScript',
          weatherCity: 'London',
          weatherLat: 51.5,
          weatherLon: -0.12,
        },
      },
    };

    const validated = backupRepo.validateBackupJson(JSON.stringify(v1Payload));
    expect(validated.valid).toBe(true);
    if (!validated.valid) return;

    expect(validated.backup.schemaVersion).toBe(DB_SCHEMA_VERSION);
    expect(validated.backup.data.workspaces[0].createdAt).toBe(1700000000000);
    expect(validated.backup.data.userPreferences?.showWelcomeBanner).toBe(true);
    expect(validated.backup.data.shortcuts).toEqual([]);
    expect(validated.backup.data.searchEngines).toEqual([]);
    expect(validated.backup.data.wallpapers).toEqual([]);
    expect(validated.backup.data.readLater).toEqual([]);
    expect(validated.backup.data.chromeBookmarks).toEqual([]);
    expect(validated.backup.data.rssFeeds).toEqual([]);

    await backupRepo.restoreBackup(validated.backup);
    const workspaces = await workspaceRepo.list();
    expect(workspaces).toHaveLength(1);
    expect(workspaces[0].name).toBe('Legacy Workspace');
    const prefs = await preferencesRepo.get();
    expect(prefs.weatherCity).toBe('London');
    expect(prefs.defaultSearchEngineId).toBe('google');
    expect(prefs.backgroundPreset).toBe('aurora');
    expect(prefs.language).toBe('en');
  });

  it('rejects unsupported future schema versions and dangerous bookmark or search engine URLs', () => {
    const future = backupRepo.validateBackupJson(
      JSON.stringify({
        schemaVersion: DB_SCHEMA_VERSION + 5,
        exportedAt: new Date().toISOString(),
        appName: 'DevSpace',
        data: {},
      }),
    );
    expect(future.valid).toBe(false);

    const xssBackup = backupRepo.validateBackupJson(
      JSON.stringify({
        schemaVersion: DB_SCHEMA_VERSION,
        exportedAt: new Date().toISOString(),
        appName: 'DevSpace',
        data: {
          workspaces: [
            {
              id: 'ws_1',
              name: 'Main',
              description: '',
              icon: 'Code2',
              layoutMode: 'grid',
              createdAt: 1,
              updatedAt: 1,
            },
          ],
          widgetInstances: [],
          bookmarks: [
            {
              id: 'bm_xss',
              title: 'Malicious',
              url: 'javascript:alert(document.cookie)',
              description: '',
              tags: [],
              createdAt: 1,
              updatedAt: 1,
            },
          ],
          notes: [],
          tasks: [],
          snippets: [],
        },
      }),
    );
    expect(xssBackup.valid).toBe(false);

    const unsafeEngine = backupRepo.validateBackupJson(
      JSON.stringify({
        schemaVersion: DB_SCHEMA_VERSION,
        exportedAt: new Date().toISOString(),
        appName: 'DevSpace',
        data: {
          workspaces: [
            {
              id: 'ws_1',
              name: 'Main',
              description: '',
              icon: 'Code2',
              layoutMode: 'grid',
              createdAt: 1,
              updatedAt: 1,
            },
          ],
          widgetInstances: [],
          bookmarks: [],
          notes: [],
          tasks: [],
          snippets: [],
          searchEngines: [
            {
              id: 'eng_bad',
              name: 'Bad',
              shortLabel: 'Bad',
              urlTemplate: 'http://localhost/search?q={query}',
              order: 0,
              createdAt: 1,
            },
          ],
        },
      }),
    );
    expect(unsafeEngine.valid).toBe(false);
  });
});
