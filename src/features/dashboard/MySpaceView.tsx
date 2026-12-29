import React, { useState } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Check,
  Columns,
  Eye,
  FolderPlus,
  LayoutGrid,
  Pencil,
  Plus,
  RotateCcw,
  Rows,
  Trash2,
  X,
} from 'lucide-react';
import { useAppStore } from '@/src/stores/appStore';
import {
  getWidgetDefinition,
  sanitizeWidgetSettings,
  WIDGET_CATEGORY_LABELS,
  WIDGET_REGISTRY,
} from '@/src/widgets/core/registry';
import { WidgetFrame } from '@/src/widgets/core/WidgetFrame';
import { WidgetErrorBoundary } from '@/src/widgets/core/WidgetErrorBoundary';
import { Button, ConfirmDialog, EmptyState, Input, Modal } from '@/src/components/ui/Primitives';
import { IconResolver } from '@/src/components/ui/IconResolver';
import { DEFAULT_HOMEPAGE_SECTIONS } from '@/src/database/seed';
import { StartHero } from './StartHero';
import { StartSearchBar } from '@/src/components/search/StartSearchBar';
import { DailyDhikrCard } from './DailyDhikrCard';
import { PrayerTimesBar } from './PrayerTimesBar';
import { QuickAccessSection } from './QuickAccessSection';
import { QuickToolsStrip } from './QuickToolsStrip';
import { t } from '@/src/lib/i18n';
import type { HomepageSectionId, WidgetInstance, WorkspaceLayoutMode } from '@/src/types';

function SortableWidgetCard({
  instance,
  isEditing,
  refreshSignal,
  layoutMode,
  canMoveUp,
  canMoveDown,
  onConfigure,
}: {
  instance: WidgetInstance;
  isEditing: boolean;
  refreshSignal: number;
  layoutMode: WorkspaceLayoutMode;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onConfigure: (instance: WidgetInstance) => void;
}) {
  const updateWidgetInstance = useAppStore((s) => s.updateWidgetInstance);
  const removeWidgetInstance = useAppStore((s) => s.removeWidgetInstance);
  const duplicateWidgetInstance = useAppStore((s) => s.duplicateWidgetInstance);
  const moveWidgetOrder = useAppStore((s) => s.moveWidgetOrder);
  const setSection = useAppStore((s) => s.setSection);

  const [localRefresh, setLocalRefresh] = useState(0);
  const definition = getWidgetDefinition(instance.widgetId);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: instance.id,
    disabled: !isEditing || instance.locked,
  });

  if (!definition) return null;

  const WidgetComponent = definition.component;
  const safeSettings = sanitizeWidgetSettings(instance.widgetId, instance.settings);

  const spanClasses =
    layoutMode === 'column'
      ? instance.size.h === 2
        ? 'min-h-[340px]'
        : 'min-h-[210px]'
      : `${instance.size.w === 2 ? 'md:col-span-2' : 'md:col-span-1'} ${
          instance.size.h === 2 ? 'row-span-2 min-h-[380px]' : 'row-span-1 min-h-[200px]'
        }`;

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.65 : 1,
    zIndex: isDragging ? 30 : undefined,
  };

  return (
    <div ref={setNodeRef} style={style} className={spanClasses}>
      <WidgetFrame
        definition={definition}
        instance={instance}
        isEditing={isEditing}
        onRefresh={() => setLocalRefresh((n) => n + 1)}
        onConfigure={() => onConfigure(instance)}
        onRemove={() => void removeWidgetInstance(instance.id)}
        onToggleLock={() => void updateWidgetInstance(instance.id, { locked: !instance.locked })}
        onToggleHide={() => void updateWidgetInstance(instance.id, { hidden: true })}
        onDuplicate={() => void duplicateWidgetInstance(instance.id)}
        onResize={(size) => void updateWidgetInstance(instance.id, { size })}
        onMoveUp={() => moveWidgetOrder(instance.id, 'up')}
        onMoveDown={() => moveWidgetOrder(instance.id, 'down')}
        canMoveUp={canMoveUp}
        canMoveDown={canMoveDown}
        dragHandleProps={{ ...attributes, ...listeners }}
      >
        <WidgetErrorBoundary widgetName={definition.name}>
          <WidgetComponent
            instance={instance}
            settings={safeSettings}
            isEditing={isEditing}
            onUpdateSettings={(next) =>
              void updateWidgetInstance(instance.id, {
                settings: { ...safeSettings, ...next },
              })
            }
            refreshSignal={refreshSignal + localRefresh}
            onNavigate={setSection}
          />
        </WidgetErrorBoundary>
      </WidgetFrame>
    </div>
  );
}

export const MySpaceView: React.FC = () => {
  const {
    workspaces,
    activeWorkspaceId,
    widgets,
    preferences,
    isEditingWorkspace,
    switchWorkspace,
    createWorkspace,
    updateWorkspace,
    deleteWorkspace,
    enterEditMode,
    saveEditMode,
    cancelEditMode,
    setDraftWidgets,
    addWidgetToActiveWorkspace,
    updateWidgetInstance,
    restoreDefaultWorkspaceLayout,
    updatePreferences,
    setSection,
  } = useAppStore();

  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId);
  const visibleWidgets = widgets.filter((w) => !w.hidden);
  const hiddenWidgets = widgets.filter((w) => w.hidden);

  const [refreshSignal, setRefreshSignal] = useState(0);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newWsModalOpen, setNewWsModalOpen] = useState(false);
  const [newWsName, setNewWsName] = useState('');
  const [newWsDesc, setNewWsDesc] = useState('');
  const [renameWsOpen, setRenameWsOpen] = useState(false);
  const [renameWsName, setRenameWsName] = useState('');
  const [renameWsDesc, setRenameWsDesc] = useState('');
  const [configWidget, setConfigWidget] = useState<WidgetInstance | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [deleteWsConfirmOpen, setDeleteWsConfirmOpen] = useState(false);
  const [catalogFilter, setCatalogFilter] = useState('');

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = visibleWidgets.findIndex((w) => w.id === active.id);
    const newIndex = visibleWidgets.findIndex((w) => w.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const movedVisible = arrayMove(visibleWidgets, oldIndex, newIndex);
    const reordered = [...movedVisible, ...hiddenWidgets].map((item, idx) => ({
      ...item,
      order: idx,
    }));
    setDraftWidgets(reordered);
  };

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWsName.trim()) return;
    await createWorkspace(newWsName, newWsDesc || 'Custom developer workspace');
    setNewWsName('');
    setNewWsDesc('');
    setNewWsModalOpen(false);
  };

  const handleRenameWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace || !renameWsName.trim()) return;
    await updateWorkspace(activeWorkspace.id, {
      name: renameWsName.trim(),
      description: renameWsDesc.trim(),
    });
    setRenameWsOpen(false);
  };

  const layoutMode: WorkspaceLayoutMode = activeWorkspace?.layoutMode ?? 'grid';

  const configDef = configWidget ? getWidgetDefinition(configWidget.widgetId) : undefined;
  const ConfigSettingsComponent = configDef?.settingsComponent;

  const filteredCatalog = WIDGET_REGISTRY.filter(
    (w) =>
      w.name.toLowerCase().includes(catalogFilter.toLowerCase()) ||
      w.description.toLowerCase().includes(catalogFilter.toLowerCase()) ||
      w.category.toLowerCase().includes(catalogFilter.toLowerCase()),
  );

  const renderSectionedLayout = () => {
    const grouped = new Map<string, WidgetInstance[]>();
    for (const w of visibleWidgets) {
      const def = getWidgetDefinition(w.widgetId);
      const cat = def ? WIDGET_CATEGORY_LABELS[def.category] : 'Other';
      const arr = grouped.get(cat) ?? [];
      arr.push(w);
      grouped.set(cat, arr);
    }

    return (
      <div className="space-y-8">
        {Array.from(grouped.entries()).map(([category, items]) => (
          <div key={category} className="space-y-3">
            <h2 className="font-display text-sm font-semibold text-[var(--text-secondary)]">
              {category}
            </h2>
            <div
              className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 auto-rows-[minmax(200px,auto)] grid-flow-dense"
              style={{ gap: 'var(--grid-gap)' }}
            >
              {items.map((instance) => {
                const visIdx = visibleWidgets.findIndex((v) => v.id === instance.id);
                return (
                  <SortableWidgetCard
                    key={instance.id}
                    instance={instance}
                    isEditing={isEditingWorkspace}
                    refreshSignal={refreshSignal}
                    layoutMode="grid"
                    canMoveUp={visIdx > 0}
                    canMoveDown={visIdx < visibleWidgets.length - 1}
                    onConfigure={setConfigWidget}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const lang = preferences.language ?? 'en';
  const copy = t(lang);

  const orderedSections =
    preferences.homepageSections && preferences.homepageSections.length > 0
      ? preferences.homepageSections
      : DEFAULT_HOMEPAGE_SECTIONS;

  const renderWidgetsSection = () => (
    <section
      aria-label="Developer workspace widgets"
      className="space-y-4 border-t border-[var(--border-subtle)]/40 pt-8"
    >
      {/* Workspace control bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="ds-glass flex items-center gap-1 rounded-xl p-1">
            {workspaces.map((ws) => {
              const active = ws.id === activeWorkspaceId;
              return (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => void switchWorkspace(ws.id)}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <IconResolver name={ws.icon} className="h-3.5 w-3.5" />
                  <span>{ws.name}</span>
                </button>
              );
            })}
          </div>

          <Button size="sm" variant="ghost" onClick={() => setNewWsModalOpen(true)}>
            <FolderPlus className="h-3.5 w-3.5" />
            {copy.newWorkspace}
          </Button>
          {activeWorkspace && (
            <Button
              size="sm"
              variant="ghost"
              aria-label="Rename current workspace"
              onClick={() => {
                setRenameWsName(activeWorkspace.name);
                setRenameWsDesc(activeWorkspace.description);
                setRenameWsOpen(true);
              }}
            >
              <Pencil className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            </Button>
          )}
          {workspaces.length > 1 && (
            <Button
              size="sm"
              variant="ghost"
              aria-label="Delete current workspace"
              onClick={() => setDeleteWsConfirmOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Layout Mode Selector */}
          {activeWorkspace && (
            <div
              className="ds-glass hidden sm:flex items-center gap-0.5 rounded-xl p-0.5"
              role="group"
              aria-label="Workspace layout mode"
            >
              {(
                [
                  { id: 'grid', label: 'Grid', Icon: LayoutGrid },
                  { id: 'column', label: 'Columns', Icon: Columns },
                  { id: 'section', label: 'Sections', Icon: Rows },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  title={`${label} layout`}
                  onClick={() => void updateWorkspace(activeWorkspace.id, { layoutMode: id })}
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs cursor-pointer transition-colors ${
                    layoutMode === id
                      ? 'bg-[var(--bg-card)] text-[var(--text-primary)] font-medium'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden lg:inline">{label}</span>
                </button>
              ))}
            </div>
          )}

          {!isEditingWorkspace ? (
            <>
              <Button size="sm" variant="secondary" onClick={() => setRefreshSignal((n) => n + 1)}>
                <RotateCcw className="h-3.5 w-3.5" />
                {copy.refresh}
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setAddModalOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                {copy.addWidget}
              </Button>
              <Button size="sm" variant="primary" onClick={enterEditMode}>
                <Pencil className="h-3.5 w-3.5" />
                {copy.editLayout}
              </Button>
            </>
          ) : (
            <>
              <Button size="sm" variant="secondary" onClick={() => setAddModalOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                {copy.addWidget}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setResetConfirmOpen(true)}>
                <RotateCcw className="h-3.5 w-3.5" />
                {copy.resetDefault}
              </Button>
              <Button size="sm" variant="ghost" onClick={cancelEditMode}>
                <X className="h-3.5 w-3.5" />
                {copy.cancel}
              </Button>
              <Button size="sm" variant="primary" onClick={() => void saveEditMode()}>
                <Check className="h-3.5 w-3.5" />
                {copy.saveChanges}
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Subtle First-Run Onboarding Banner */}
      {preferences.showWelcomeBanner && !isEditingWorkspace && (
        <div className="ds-glass flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-xs">
          <p className="text-[var(--text-secondary)]">
            <span className="font-semibold text-[var(--text-primary)]">{copy.tipPrefix}</span>{' '}
            {copy.tipText}
          </p>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => void updatePreferences({ showWelcomeBanner: false })}
          >
            {copy.dismiss}
          </Button>
        </div>
      )}

      {isEditingWorkspace && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/10 px-4 py-2.5 text-xs text-[var(--text-primary)]">
          <span>
            Edit Mode active — drag widgets by their grip handle to reorder, resize from the widget header, or lock positions.
          </span>
          {hiddenWidgets.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[var(--text-secondary)]">Hidden ({hiddenWidgets.length}):</span>
              {hiddenWidgets.map((hw) => {
                const def = getWidgetDefinition(hw.widgetId);
                return (
                  <button
                    key={hw.id}
                    type="button"
                    onClick={() => void updateWidgetInstance(hw.id, { hidden: false })}
                    className="inline-flex items-center gap-1 rounded border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 py-1 text-xs hover:border-[var(--accent-primary)] cursor-pointer"
                  >
                    <Eye className="h-3 w-3" />
                    Show {def?.name ?? hw.widgetId}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {visibleWidgets.length === 0 ? (
        <div className="rounded-[var(--radius-card)] border border-dashed border-[var(--border-default)] bg-[var(--bg-secondary)]/40 py-12">
          <EmptyState
            icon={<LayoutGrid className="h-8 w-8" />}
            title="This workspace has no visible widgets"
            description="Add productivity, news, or developer widgets from the catalog to build your workflow."
            action={
              <div className="flex gap-2">
                <Button variant="primary" size="sm" onClick={() => setAddModalOpen(true)}>
                  <Plus className="h-3.5 w-3.5" />
                  Add Widget
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setSection('widget-studio')}>
                  Open Widget Studio
                </Button>
              </div>
            }
          />
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={visibleWidgets.map((w) => w.id)} strategy={rectSortingStrategy}>
            {layoutMode === 'section' ? (
              renderSectionedLayout()
            ) : layoutMode === 'column' ? (
              <div
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
                style={{ gap: 'var(--grid-gap)' }}
              >
                {visibleWidgets.map((instance, idx) => (
                  <SortableWidgetCard
                    key={instance.id}
                    instance={instance}
                    isEditing={isEditingWorkspace}
                    refreshSignal={refreshSignal}
                    layoutMode="column"
                    canMoveUp={idx > 0}
                    canMoveDown={idx < visibleWidgets.length - 1}
                    onConfigure={setConfigWidget}
                  />
                ))}
              </div>
            ) : (
              <div
                className={`grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 auto-rows-[minmax(200px,auto)] grid-flow-dense ${
                  isEditingWorkspace
                    ? 'rounded-[var(--radius-card)] border border-dashed border-[var(--border-default)] p-2'
                    : ''
                }`}
                style={{ gap: 'var(--grid-gap)' }}
              >
                {visibleWidgets.map((instance, idx) => (
                  <SortableWidgetCard
                    key={instance.id}
                    instance={instance}
                    isEditing={isEditingWorkspace}
                    refreshSignal={refreshSignal}
                    layoutMode="grid"
                    canMoveUp={idx > 0}
                    canMoveDown={idx < visibleWidgets.length - 1}
                    onConfigure={setConfigWidget}
                  />
                ))}
              </div>
            )}
          </SortableContext>
        </DndContext>
      )}
    </section>
  );

  const sectionRenderers: Record<HomepageSectionId, () => React.ReactNode> = {
    hero: () => <StartHero />,
    search: () => <StartSearchBar />,
    dhikr: () => <DailyDhikrCard />,
    prayer: () => <PrayerTimesBar />,
    'quick-access': () => <QuickAccessSection />,
    'quick-tools': () => <QuickToolsStrip />,
    widgets: () => renderWidgetsSection(),
  };

  return (
    <div className="space-y-5">
      {orderedSections
        .filter((s) => s.enabled)
        .map((s) => (
          <React.Fragment key={s.id}>{sectionRenderers[s.id]()}</React.Fragment>
        ))}

      {/* Quick Add Widget Modal */}
      <Modal
        open={addModalOpen}
        onOpenChange={setAddModalOpen}
        title="Add Widget to Workspace"
        description={`Adding to ${activeWorkspace?.name ?? 'workspace'}`}
        maxWidth="max-w-2xl"
      >
        <div className="space-y-3">
          <Input
            value={catalogFilter}
            onChange={(e) => setCatalogFilter(e.target.value)}
            placeholder="Search widgets by name or category..."
          />
          <div className="grid max-h-[55vh] grid-cols-1 gap-2.5 overflow-y-auto sm:grid-cols-2">
            {filteredCatalog.map((def) => (
              <div
                key={def.id}
                className="flex items-start justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-card)] p-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <IconResolver name={def.icon} className="h-4 w-4 text-[var(--accent-primary)]" />
                    <span className="text-sm font-semibold text-[var(--text-primary)]">{def.name}</span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{def.description}</p>
                  <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                    {WIDGET_CATEGORY_LABELS[def.category]} · {def.defaultSize.w}×{def.defaultSize.h}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={async () => {
                    await addWidgetToActiveWorkspace(def.id, def.defaultSize, def.defaultSettings);
                    setAddModalOpen(false);
                  }}
                >
                  Add
                </Button>
              </div>
            ))}
          </div>
        </div>
      </Modal>

      {/* Create Workspace Modal */}
      <Modal
        open={newWsModalOpen}
        onOpenChange={setNewWsModalOpen}
        title="Create Workspace"
        description="Workspaces keep independent widget layouts and settings."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateWorkspace} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Workspace Name
            </label>
            <Input
              required
              value={newWsName}
              onChange={(e) => setNewWsName(e.target.value)}
              placeholder="e.g. Freelance, Research, DevOps"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Description
            </label>
            <Input
              value={newWsDesc}
              onChange={(e) => setNewWsDesc(e.target.value)}
              placeholder="Optional short description"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setNewWsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Create Workspace
            </Button>
          </div>
        </form>
      </Modal>

      {/* Rename Workspace Modal */}
      <Modal
        open={renameWsOpen}
        onOpenChange={setRenameWsOpen}
        title="Rename Workspace"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleRenameWorkspace} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Workspace Name
            </label>
            <Input
              required
              value={renameWsName}
              onChange={(e) => setRenameWsName(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Description
            </label>
            <Input
              value={renameWsDesc}
              onChange={(e) => setRenameWsDesc(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setRenameWsOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Workspace
            </Button>
          </div>
        </form>
      </Modal>

      {/* Configure Widget Modal */}
      <Modal
        open={Boolean(configWidget)}
        onOpenChange={(open) => !open && setConfigWidget(null)}
        title={`Configure ${configDef?.name ?? 'Widget'}`}
        description={configDef?.description}
        maxWidth="max-w-md"
      >
        {configWidget && configDef && (
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Custom Title
              </label>
              <Input
                value={configWidget.title ?? ''}
                placeholder={configDef.name}
                onChange={(e) => {
                  const title = e.target.value;
                  setConfigWidget({ ...configWidget, title });
                  void updateWidgetInstance(configWidget.id, { title });
                }}
              />
            </div>

            {ConfigSettingsComponent && (
              <div className="border-t border-[var(--border-subtle)] pt-3">
                <ConfigSettingsComponent
                  settings={sanitizeWidgetSettings(configWidget.widgetId, configWidget.settings)}
                  onChange={(next) => {
                    const merged = sanitizeWidgetSettings(configWidget.widgetId, {
                      ...configWidget.settings,
                      ...next,
                    });
                    setConfigWidget({ ...configWidget, settings: merged });
                    void updateWidgetInstance(configWidget.id, { settings: merged });
                  }}
                />
              </div>
            )}

            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  const reset = { ...configDef.defaultSettings };
                  setConfigWidget({ ...configWidget, title: undefined, settings: reset });
                  void updateWidgetInstance(configWidget.id, { title: undefined, settings: reset });
                }}
              >
                Reset Defaults
              </Button>
              <Button size="sm" variant="primary" onClick={() => setConfigWidget(null)}>
                Done
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={resetConfirmOpen}
        onOpenChange={setResetConfirmOpen}
        title="Restore Default Workspace Layout?"
        description="This replaces the current workspace widget layout with the default starter arrangement."
        confirmLabel="Restore Default"
        danger
        onConfirm={restoreDefaultWorkspaceLayout}
      />

      <ConfirmDialog
        open={deleteWsConfirmOpen}
        onOpenChange={setDeleteWsConfirmOpen}
        title={`Delete "${activeWorkspace?.name ?? 'workspace'}"?`}
        description="All widget layouts inside this workspace will be permanently removed."
        confirmLabel="Delete Workspace"
        danger
        onConfirm={() => (activeWorkspace ? deleteWorkspace(activeWorkspace.id) : Promise.resolve())}
      />
    </div>
  );
};
