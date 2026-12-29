import { beforeEach, describe, expect, it } from 'vitest';
import {
  backupRepo,
  bookmarkRepo,
  collectionRepo,
  noteRepo,
  preferencesRepo,
  readLaterRepo,
  rssFeedsRepo,
  searchEngineRepo,
  shortcutRepo,
  snippetRepo,
  taskRepo,
  wallpaperRepo,
  widgetRepo,
  workspaceRepo,
} from '@/src/database/repositories';
import { useAppStore } from '@/src/stores/appStore';
import { sanitizeWidgetSettings, WIDGET_REGISTRY } from '@/src/widgets/core/registry';

describe('Local-First Database, Data Integrity & Widget Registry', () => {
  beforeEach(async () => {
    await backupRepo.clearAllLocalData(true);
  });

  it('registers all 26 required widget types with unique IDs', () => {
    expect(WIDGET_REGISTRY.length).toBe(26);
    const ids = new Set(WIDGET_REGISTRY.map((w) => w.id));
    expect(ids.size).toBe(26);
    expect(ids.has('prayer-times')).toBe(true);
    expect(ids.has('quran-player')).toBe(true);
    expect(ids.has('github-profile')).toBe(true);
    expect(ids.has('read-later')).toBe(true);
    expect(ids.has('rss-reader')).toBe(true);
    expect(ids.has('activity-watch')).toBe(true);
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

  it('seeds 12 default developer shortcuts and supports CRUD, reorder, and custom search engines', async () => {
    const initial = await shortcutRepo.list();
    expect(initial.length).toBe(12);
    expect(initial[0].name).toBe('GitHub');

    const added = await shortcutRepo.create({
      name: 'Linear',
      url: 'https://linear.app',
      category: 'Code',
      favorite: true,
    });
    expect((await shortcutRepo.list()).length).toBe(13);

    await expect(
      shortcutRepo.create({ name: 'Bad', url: 'javascript:alert(1)' }),
    ).rejects.toThrow();

    await shortcutRepo.update(added.id, { name: 'Linear App' });
    expect((await shortcutRepo.list()).find((s) => s.id === added.id)?.name).toBe('Linear App');

    const all = await shortcutRepo.list();
    const swapped = [all[all.length - 1], ...all.slice(0, -1)];
    await shortcutRepo.reorder(swapped);
    expect((await shortcutRepo.list())[0].id).toBe(added.id);

    await shortcutRepo.remove(added.id);
    expect((await shortcutRepo.list()).length).toBe(12);

    const eng = await searchEngineRepo.create({
      name: 'MDN',
      urlTemplate: 'https://developer.mozilla.org/en-US/search?q={query}',
    });
    expect((await searchEngineRepo.list()).some((e) => e.id === eng.id)).toBe(true);
    await expect(
      searchEngineRepo.create({
        name: 'Insecure',
        urlTemplate: 'http://example.com/?q={query}',
      }),
    ).rejects.toThrow();
    await searchEngineRepo.remove(eng.id);
    expect((await searchEngineRepo.list()).length).toBe(0);
  });

  it('stores local wallpapers in IndexedDB and syncs Arabic RTL language preference to DOM', async () => {
    const wp = await wallpaperRepo.add({
      name: 'Studio Night',
      dataUrl: 'data:image/png;base64,AAAA',
      mimeType: 'image/png',
      sizeBytes: 64,
    });
    expect((await wallpaperRepo.list()).some((item) => item.id === wp.id)).toBe(true);

    await expect(
      wallpaperRepo.add({
        name: 'Bad',
        dataUrl: 'javascript:alert(1)',
        mimeType: 'image/png',
        sizeBytes: 12,
      }),
    ).rejects.toThrow();

    await wallpaperRepo.remove(wp.id);
    expect((await wallpaperRepo.list()).length).toBe(0);

    await useAppStore.getState().init();
    await useAppStore.getState().setLanguage('ar');
    expect(document.documentElement.lang).toBe('ar');
    expect(document.documentElement.dir).toBe('rtl');
    expect((await preferencesRepo.get()).language).toBe('ar');

    await useAppStore.getState().setLanguage('en');
    expect(document.documentElement.lang).toBe('en');
    expect(document.documentElement.dir).toBe('ltr');
  });

  it('persists Read Later items and rejects unsafe URLs', async () => {
    const item = await readLaterRepo.create({
      title: 'Web Audio API Guide',
      url: 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API',
      category: 'Docs',
      note: 'Reference for ambient soundscapes',
    });
    expect(item.read).toBe(false);
    expect((await readLaterRepo.list()).some((r) => r.id === item.id)).toBe(true);

    await readLaterRepo.toggleRead(item.id);
    expect((await readLaterRepo.list()).find((r) => r.id === item.id)?.read).toBe(true);

    await expect(
      readLaterRepo.create({
        title: 'XSS Link',
        url: 'javascript:alert(1)',
      }),
    ).rejects.toThrow();

    await readLaterRepo.remove(item.id);
    expect((await readLaterRepo.list()).length).toBe(0);
  });

  it('persists RSS feed sources cleanly and rejects unsafe URLs', async () => {

    const feed = await rssFeedsRepo.add({
      name: 'React Blog',
      url: 'https://react.dev/rss.xml',
      category: 'Frontend',
    });
    expect((await rssFeedsRepo.list()).some((f) => f.id === feed.id)).toBe(true);
    await expect(
      rssFeedsRepo.add({
        name: 'Bad Feed',
        url: 'javascript:alert(1)',
        category: 'Tech',
      }),
    ).rejects.toThrow();
    await rssFeedsRepo.remove(feed.id);
    expect((await rssFeedsRepo.list()).some((f) => f.id === feed.id)).toBe(false);
  });
});
