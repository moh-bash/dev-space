import { beforeEach, describe, expect, it } from 'vitest';
import {
  backupRepo,
  cacheRepo,
  noteRepo,
  preferencesRepo,
  workspaceRepo,
} from '@/src/database/repositories';
import { DB_SCHEMA_VERSION } from '@/src/database/db';

describe('Backup Validation & Versioned Migrations', () => {
  beforeEach(async () => {
    await backupRepo.clearAllLocalData(true);
  });

  it('exports valid JSON backup, validates strict schema, restores data, and clears stale cache', async () => {
    await noteRepo.create({ title: 'Backup Sentinel', content: 'Must survive restore' });
    await cacheRepo.set('stale:key', { ok: true }, 60_000);
    const exported = await backupRepo.exportBackup();
    const raw = JSON.stringify(exported);

    const validated = backupRepo.validateBackupJson(raw);
    expect(validated.valid).toBe(true);

    await backupRepo.clearAllLocalData(false);
    expect((await noteRepo.list()).length).toBe(0);

    await cacheRepo.set('pre-restore:key', { old: true }, 60_000);
    if (validated.valid) {
      await backupRepo.restoreBackup(validated.backup);
    }
    const restoredNotes = await noteRepo.list();
    expect(restoredNotes.some((n) => n.title === 'Backup Sentinel')).toBe(true);
    expect(await cacheRepo.count()).toBe(0);
  });

  it('migrates v1 backup payloads cleanly to current v3 schema', async () => {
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

    await backupRepo.restoreBackup(validated.backup);
    const workspaces = await workspaceRepo.list();
    expect(workspaces).toHaveLength(1);
    expect(workspaces[0].name).toBe('Legacy Workspace');
    expect((await preferencesRepo.get()).weatherCity).toBe('London');
  });

  it('rejects unsupported future schema versions and dangerous bookmark URLs', () => {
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
  });
});
