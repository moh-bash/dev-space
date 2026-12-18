import { beforeEach, describe, expect, it } from 'vitest';
import {
  backupRepo,
  bookmarkRepo,
  noteRepo,
  preferencesRepo,
  snippetRepo,
  taskRepo,
  widgetRepo,
  workspaceRepo,
} from '@/src/database/repositories';
import { WIDGET_REGISTRY } from '@/src/widgets/core/registry';

describe('Local-First Database & Widget Registry', () => {
  beforeEach(async () => {
    await backupRepo.clearAllLocalData(true);
  });

  it('registers all 20 required widget types with unique IDs', () => {
    expect(WIDGET_REGISTRY.length).toBe(20);
    const ids = new Set(WIDGET_REGISTRY.map((w) => w.id));
    expect(ids.size).toBe(20);
  });

  it('creates independent workspaces and persists widget additions, resizes, and settings', async () => {
    const ws = await workspaceRepo.create({
      name: 'Freelance',
      description: 'Client engineering',
    });

    const added = await widgetRepo.add({
      workspaceId: ws.id,
      widgetId: 'todo-list',
      size: { w: 1, h: 1 },
      settings: { showCompleted: false },
    });

    await widgetRepo.update(added.id, {
      size: { w: 2, h: 2 },
      settings: { showCompleted: true },
    });

    const wsWidgets = await widgetRepo.listByWorkspace(ws.id);
    expect(wsWidgets).toHaveLength(1);
    expect(wsWidgets[0].size).toEqual({ w: 2, h: 2 });
    expect(wsWidgets[0].settings).toEqual({ showCompleted: true });

    const devWidgets = await widgetRepo.listByWorkspace('ws_development');
    expect(devWidgets.length).toBeGreaterThan(1);
  });

  it('persists tasks, notes, bookmarks, snippets, and theme preferences', async () => {
    const task = await taskRepo.create({ title: 'Write unit tests', priority: 'high' });
    await taskRepo.toggle(task.id);
    const note = await noteRepo.create({ title: 'Architecture', content: 'Local-first' });
    const bm = await bookmarkRepo.create({ title: 'Vite', url: 'https://vite.dev' });
    const snip = await snippetRepo.create({
      title: 'Sleep',
      language: 'ts',
      code: 'const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));',
    });
    await preferencesRepo.update({ theme: 'midnight-blue' });

    const tasks = await taskRepo.list();
    expect(tasks.find((t) => t.id === task.id)?.completed).toBe(true);
    expect((await noteRepo.list()).some((n) => n.id === note.id)).toBe(true);
    expect((await bookmarkRepo.list()).some((b) => b.id === bm.id)).toBe(true);
    expect((await snippetRepo.list()).some((s) => s.id === snip.id)).toBe(true);
    expect((await preferencesRepo.get()).theme).toBe('midnight-blue');
  });

  it('exports valid JSON backup, validates schema, restores data, and clears local storage', async () => {
    await noteRepo.create({ title: 'Backup Sentinel', content: 'Must survive restore' });
    const exported = await backupRepo.exportBackup();
    const raw = JSON.stringify(exported);

    const validated = backupRepo.validateBackupJson(raw);
    expect(validated.valid).toBe(true);

    const bad = backupRepo.validateBackupJson('{"appName":"Other"}');
    expect(bad.valid).toBe(false);

    await backupRepo.clearAllLocalData(false);
    expect((await noteRepo.list()).length).toBe(0);

    if (validated.valid) {
      await backupRepo.restoreBackup(validated.backup);
    }
    const restoredNotes = await noteRepo.list();
    expect(restoredNotes.some((n) => n.title === 'Backup Sentinel')).toBe(true);
  });
});
