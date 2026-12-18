import React, { useState } from 'react';
import { Eye, Layers, Plus, Search, Trash2 } from 'lucide-react';
import { useAppStore } from '@/src/stores/appStore';
import {
  getWidgetDefinition,
  WIDGET_CATEGORY_LABELS,
  WIDGET_REGISTRY,
} from '@/src/widgets/core/registry';
import { Button, Input, Modal } from '@/src/components/ui/Primitives';
import { IconResolver } from '@/src/components/ui/IconResolver';
import { WidgetErrorBoundary } from '@/src/widgets/core/WidgetErrorBoundary';
import type { WidgetCategory, WidgetDefinition } from '@/src/types';

const WORKSPACE_TEMPLATES = [
  {
    id: 'tpl_fullstack',
    name: 'Full-Stack Engineering Cockpit',
    description: 'GitHub Trending, Releases, npm Watcher, Todo List, Pomodoro, and Quick Notes.',
    widgets: [
      { widgetId: 'github-trending', size: { w: 2 as const, h: 2 as const } },
      { widgetId: 'todo-list', size: { w: 1 as const, h: 2 as const } },
      { widgetId: 'pomodoro-timer', size: { w: 1 as const, h: 1 as const } },
      { widgetId: 'npm-watcher', size: { w: 1 as const, h: 1 as const } },
      { widgetId: 'quick-notes', size: { w: 2 as const, h: 1 as const } },
    ],
  },
  {
    id: 'tpl_research',
    name: 'Tech Radar & Reading',
    description: 'Hacker News, DEV Articles, GitHub Search, Documentation Links, and Bookmarks.',
    widgets: [
      { widgetId: 'hacker-news', size: { w: 1 as const, h: 2 as const } },
      { widgetId: 'dev-articles', size: { w: 2 as const, h: 2 as const } },
      { widgetId: 'github-search', size: { w: 1 as const, h: 2 as const } },
      { widgetId: 'documentation-links', size: { w: 2 as const, h: 1 as const } },
      { widgetId: 'bookmarks', size: { w: 2 as const, h: 1 as const } },
    ],
  },
  {
    id: 'tpl_focus',
    name: 'Deep Focus & Goals',
    description: 'Digital Clock, Pomodoro Timer, Daily Goals, Quick Notes, and Weather.',
    widgets: [
      { widgetId: 'digital-clock', size: { w: 1 as const, h: 1 as const } },
      { widgetId: 'pomodoro-timer', size: { w: 1 as const, h: 1 as const } },
      { widgetId: 'daily-goals', size: { w: 1 as const, h: 1 as const } },
      { widgetId: 'weather', size: { w: 1 as const, h: 1 as const } },
      { widgetId: 'quick-notes', size: { w: 2 as const, h: 1 as const } },
      { widgetId: 'saved-snippets', size: { w: 2 as const, h: 1 as const } },
    ],
  },
];

export const WidgetStudioView: React.FC = () => {
  const {
    workspaces,
    activeWorkspaceId,
    widgets,
    addWidgetToActiveWorkspace,
    removeWidgetInstance,
    updateWidgetInstance,
    createWorkspace,
    setSection,
  } = useAppStore();

  const [category, setCategory] = useState<WidgetCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [previewDef, setPreviewDef] = useState<WidgetDefinition | null>(null);

  const activeWs = workspaces.find((w) => w.id === activeWorkspaceId);

  const filtered = WIDGET_REGISTRY.filter((w) => {
    if (category !== 'all' && w.category !== category) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return w.name.toLowerCase().includes(q) || w.description.toLowerCase().includes(q);
  });

  const applyTemplate = async (tpl: (typeof WORKSPACE_TEMPLATES)[number]) => {
    await createWorkspace(tpl.name, tpl.description, 'grid');
    for (const item of tpl.widgets) {
      const def = getWidgetDefinition(item.widgetId);
      if (def) {
        await addWidgetToActiveWorkspace(def.id, item.size, def.defaultSettings);
      }
    }
    setSection('my-space');
  };

  const PreviewComponent = previewDef?.component;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">Widget Studio</h1>
        <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
          Browse all {WIDGET_REGISTRY.length} widgets, preview behavior, manage active widgets in{' '}
          <span className="font-medium text-[var(--text-primary)]">{activeWs?.name}</span>, or launch workspace templates.
        </p>
      </div>

      {/* Workspace Templates */}
      <section className="space-y-3">
        <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
          Workspace Templates
        </h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {WORKSPACE_TEMPLATES.map((tpl) => (
            <div
              key={tpl.id}
              className="flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-[var(--accent-primary)]" />
                  <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                    {tpl.name}
                  </h3>
                </div>
                <p className="mt-1.5 text-xs text-[var(--text-secondary)]">{tpl.description}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                <span className="text-xs text-[var(--text-muted)] tabular-nums">
                  {tpl.widgets.length} widgets
                </span>
                <Button size="sm" variant="secondary" onClick={() => void applyTemplate(tpl)}>
                  Create from Template
                </Button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Installed Widgets in Active Workspace */}
      <section className="space-y-3">
        <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
          Installed in {activeWs?.name} ({widgets.length})
        </h2>
        <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)]">
          {widgets.map((inst) => {
            const def = getWidgetDefinition(inst.widgetId);
            if (!def) return null;
            return (
              <div key={inst.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <IconResolver name={def.icon} className="h-4 w-4 text-[var(--accent-primary)]" />
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      {inst.title || def.name}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {WIDGET_CATEGORY_LABELS[def.category]} · {inst.size.w}×{inst.size.h}{' '}
                      {inst.hidden ? '· Hidden' : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => void updateWidgetInstance(inst.id, { hidden: !inst.hidden })}
                  >
                    {inst.hidden ? 'Show' : 'Hide'}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={inst.locked}
                    onClick={() => void removeWidgetInstance(inst.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-[var(--status-error)]" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Widget Catalog */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
            Widget Catalog
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search widget catalog..."
              className="pl-9"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] p-1 w-fit">
          <button
            type="button"
            onClick={() => setCategory('all')}
            className={`rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
              category === 'all'
                ? 'bg-[var(--bg-card)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            All
          </button>
          {(['productivity', 'developer', 'news', 'information', 'resources', 'personal'] as const).map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  category === cat
                    ? 'bg-[var(--bg-card)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {WIDGET_CATEGORY_LABELS[cat]}
              </button>
            ),
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((def) => {
            const countInstalled = widgets.filter((w) => w.widgetId === def.id).length;
            return (
              <article
                key={def.id}
                className="flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <IconResolver name={def.icon} className="h-4 w-4 text-[var(--accent-primary)]" />
                      <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                        {def.name}
                      </h3>
                    </div>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {def.defaultSize.w}×{def.defaultSize.h}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {def.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {WIDGET_CATEGORY_LABELS[def.category]}
                    {countInstalled > 0 ? ` · ${countInstalled} active` : ''}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button size="sm" variant="ghost" onClick={() => setPreviewDef(def)}>
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() =>
                        void addWidgetToActiveWorkspace(def.id, def.defaultSize, def.defaultSettings)
                      }
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Live Preview Modal */}
      <Modal
        open={Boolean(previewDef)}
        onOpenChange={(open) => !open && setPreviewDef(null)}
        title={previewDef?.name ?? 'Widget Preview'}
        description={previewDef?.description}
        maxWidth="max-w-xl"
      >
        {previewDef && PreviewComponent && (
          <div className="space-y-4">
            <div className="h-72 overflow-y-auto rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4">
              <WidgetErrorBoundary widgetName={previewDef.name}>
                <PreviewComponent
                  instance={{
                    id: 'preview',
                    workspaceId: activeWorkspaceId,
                    widgetId: previewDef.id,
                    order: 0,
                    size: previewDef.defaultSize,
                    hidden: false,
                    locked: false,
                    settings: previewDef.defaultSettings,
                    createdAt: Date.now(),
                    updatedAt: Date.now(),
                  }}
                  settings={previewDef.defaultSettings}
                  isEditing={false}
                  onUpdateSettings={() => {}}
                  refreshSignal={0}
                />
              </WidgetErrorBoundary>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setPreviewDef(null)}>
                Close
              </Button>
              <Button
                variant="primary"
                onClick={async () => {
                  await addWidgetToActiveWorkspace(
                    previewDef.id,
                    previewDef.defaultSize,
                    previewDef.defaultSettings,
                  );
                  setPreviewDef(null);
                }}
              >
                Add to {activeWs?.name}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
