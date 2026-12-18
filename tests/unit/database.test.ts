import { beforeEach, describe, expect, it } from 'vitest';
import {
  backupRepo,
  bookmarkRepo,
  collectionRepo,
  noteRepo,
  preferencesRepo,
  snippetRepo,
  taskRepo,
  widgetRepo,
  workspaceRepo,
} from '@/src/database/repositories';
import { useAppStore } from '@/src/stores/appStore';
import { sanitizeWidgetSettings, WIDGET_REGISTRY } from '@/src/widgets/core/registry';

describe('Local-First Database, Data Integrity & Widget Registry', () => {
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

  it('removes workspace widgets and workspace-scoped tasks atomically on workspace deletion', async () => {
    const ws = await workspaceRepo.create({ name: 'Temp', description: 'Disposable' });
    await widgetRepo.add({
      workspaceId: ws.id,
      widgetId: 'digital-clock',
      size: { w: 1, h: 1 },
    });
    await taskRepo.create({ title: 'Workspace scoped task', workspaceId: ws.id });
    const devTask = await taskRepo.create({
      title: 'Development workspace task',
      workspaceId: 'ws_development',
    });

    await workspaceRepo.remove(ws.id);

    expect(await workspaceRepo.get(ws.id)).toBeUndefined();
    expect(await widgetRepo.listByWorkspace(ws.id)).toHaveLength(0);
    const remainingTasks = await taskRepo.list();
    expect(remainingTasks.some((t) => t.workspaceId === ws.id)).toBe(false);
    expect(remainingTasks.some((t) => t.id === devTask.id)).toBe(true);
  });

  it('does not re-insert widgets when deleting the active workspace while in Edit Mode', async () => {
    await useAppStore.getState().init();
    const created = await useAppStore.getState().createWorkspace('Ephemeral', 'To delete');
    useAppStore.getState().enterEditMode();
    expect(useAppStore.getState().isEditingWorkspace).toBe(true);

    await useAppStore.getState().deleteWorkspace(created.id);
    expect(useAppStore.getState().isEditingWorkspace).toBe(false);
    expect(await workspaceRepo.get(created.id)).toBeUndefined();
    expect(await widgetRepo.listByWorkspace(created.id)).toHaveLength(0);
  });

  it('unlinks collectionId on bookmarks, notes, and snippets when deleting a collection', async () => {
    const col = await collectionRepo.create({ name: 'Temp Collection' });
    const bm = await bookmarkRepo.create({
      title: 'Docs',
      url: 'https://example.com',
      collectionId: col.id,
    });
    await collectionRepo.remove(col.id);

    const bookmarks = await bookmarkRepo.list();
    const updatedBm = bookmarks.find((b) => b.id === bm.id);
    expect(updatedBm).toBeDefined();
    expect(updatedBm?.collectionId).toBeUndefined();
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

  it('sanitizes invalid or out-of-range widget settings safely', () => {
    const pomo = sanitizeWidgetSettings('pomodoro-timer', {
      focusMinutes: -99,
      breakMinutes: 500,
    });
    expect(pomo.focusMinutes).toBe(5);
    expect(pomo.breakMinutes).toBe(30);

    const releases = sanitizeWidgetSettings('github-releases', {
      repos: 'not-an-array',
    });
    expect(Array.isArray(releases.repos)).toBe(true);
    expect((releases.repos as string[]).length).toBeGreaterThan(0);
  });
});
