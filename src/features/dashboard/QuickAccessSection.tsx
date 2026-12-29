import React, { useMemo, useState } from 'react';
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
  ChevronDown,
  ChevronUp,
  GripHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Star,
  Trash2,
} from 'lucide-react';
import { useAppStore } from '@/src/stores/appStore';
import { isSafeHttpUrl } from '@/src/lib/security';
import { SHORTCUT_ICON_OPTIONS, ShortcutIcon } from '@/src/components/ui/ShortcutIcon';
import { Button, ConfirmDialog, Input, Modal } from '@/src/components/ui/Primitives';
import { t } from '@/src/lib/i18n';
import { translateShortcutCategory } from '@/src/lib/wallpapers';
import type { ShortcutCategory, ShortcutItem } from '@/src/types';

const CATEGORIES: ShortcutCategory[] = [
  'Code',
  'Docs',
  'Cloud',
  'Design',
  'Community',
  'AI',
  'General',
];

type FilterTab = 'All' | 'Favorites' | ShortcutCategory;

function getDisplayHost(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return rawUrl;
  }
}

interface SortableShortcutTileProps {
  shortcut: ShortcutItem;
  canDrag: boolean;
  defaultOpenInNewTab: boolean;
  onEdit: (item: ShortcutItem) => void;
  onToggleFavorite: (item: ShortcutItem) => void;
  onDelete: (item: ShortcutItem) => void;
}

const SortableShortcutTile: React.FC<SortableShortcutTileProps> = ({
  shortcut,
  canDrag,
  defaultOpenInNewTab,
  onEdit,
  onToggleFavorite,
  onDelete,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: shortcut.id, disabled: !canDrag });

  const openNewTab = shortcut.openInNewTab ?? defaultOpenInNewTab;
  const host = getDisplayHost(shortcut.url);

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.55 : 1,
    zIndex: isDragging ? 30 : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="ds-glass group relative flex flex-col items-center rounded-xl px-2 py-2.5 text-center transition-all duration-150 hover:border-[var(--accent-primary)]/50 hover:-translate-y-0.5"
    >
      {/* Subtle Hover Actions */}
      <div className="pointer-events-none absolute right-1 top-1 flex items-center gap-0.5 rounded-md bg-[var(--bg-surface)]/95 p-0.5 opacity-0 shadow-sm transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100">
        {canDrag && (
          <button
            type="button"
            {...attributes}
            {...listeners}
            aria-label={`Reorder ${shortcut.name}`}
            className="cursor-grab active:cursor-grabbing rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] touch-none"
          >
            <GripHorizontal className="h-3 w-3" />
          </button>
        )}
        <button
          type="button"
          onClick={() => onToggleFavorite(shortcut)}
          aria-label={shortcut.favorite ? `Unfavorite ${shortcut.name}` : `Favorite ${shortcut.name}`}
          className="rounded p-1 text-[var(--text-muted)] hover:text-amber-400 cursor-pointer"
        >
          <Star
            className={`h-3 w-3 ${shortcut.favorite ? 'fill-amber-400 text-amber-400' : ''}`}
          />
        </button>
        <button
          type="button"
          onClick={() => onEdit(shortcut)}
          aria-label={`Edit ${shortcut.name}`}
          className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <Pencil className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(shortcut)}
          aria-label={`Remove ${shortcut.name}`}
          className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--status-error)] cursor-pointer"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>

      {/* Favorite tiny mark when idle */}
      {shortcut.favorite && (
        <Star
          aria-hidden="true"
          className="absolute left-2 top-2 h-2.5 w-2.5 fill-amber-400/75 text-amber-400/75 transition-opacity group-hover:opacity-0"
        />
      )}

      <a
        href={shortcut.url}
        target={openNewTab ? '_blank' : undefined}
        rel={openNewTab ? 'noopener noreferrer' : undefined}
        title={`${shortcut.name} — ${host}`}
        className="flex w-full flex-col items-center gap-1.5 focus:outline-none"
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/90 transition-transform duration-150 group-hover:scale-105 group-hover:border-[var(--border-default)]">
          <ShortcutIcon icon={shortcut.icon} name={shortcut.name} className="h-4.5 w-4.5" />
        </div>
        <p className="w-full truncate text-[11px] font-medium text-[var(--text-primary)]">
          {shortcut.name}
        </p>
      </a>
    </div>
  );
};

export const QuickAccessSection: React.FC = () => {
  const lang = useAppStore((s) => s.preferences.language ?? 'en');
  const copy = t(lang);
  const shortcuts = useAppStore((s) => s.shortcuts);
  const visibleShortcutsLimit = useAppStore((s) => s.preferences.visibleShortcutsLimit ?? 12);
  const shortcutsCollapsed = useAppStore((s) => s.preferences.shortcutsCollapsed ?? true);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const defaultOpenInNewTab = useAppStore((s) => s.preferences.shortcutOpenInNewTab ?? true);
  const addShortcut = useAppStore((s) => s.addShortcut);
  const updateShortcut = useAppStore((s) => s.updateShortcut);
  const deleteShortcut = useAppStore((s) => s.deleteShortcut);
  const reorderShortcuts = useAppStore((s) => s.reorderShortcuts);
  const resetDefaultShortcuts = useAppStore((s) => s.resetDefaultShortcuts);

  const [filter, setFilter] = useState<FilterTab>('All');
  const [expanded, setExpanded] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ShortcutItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ShortcutItem | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  // Modal form state
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState<ShortcutCategory>('Code');
  const [icon, setIcon] = useState('globe');
  const [openInNewTab, setOpenInNewTab] = useState(defaultOpenInNewTab);
  const [favorite, setFavorite] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const availableCategories = useMemo(() => {
    const present = new Set<ShortcutCategory>();
    shortcuts.forEach((s) => present.add(s.category));
    return CATEGORIES.filter((c) => present.has(c));
  }, [shortcuts]);

  const filteredShortcuts = useMemo(() => {
    if (filter === 'All') return shortcuts;
    if (filter === 'Favorites') return shortcuts.filter((s) => s.favorite);
    return shortcuts.filter((s) => s.category === filter);
  }, [shortcuts, filter]);

  const collapsedRowSize = 6;
  const effectiveLimit = shortcutsCollapsed && !expanded ? collapsedRowSize : visibleShortcutsLimit;
  const hasOverflow = filteredShortcuts.length > collapsedRowSize;
  const displayedShortcuts =
    expanded || filteredShortcuts.length <= effectiveLimit
      ? filteredShortcuts
      : filteredShortcuts.slice(0, effectiveLimit);

  const canDrag = filter === 'All';

  const openAddModal = () => {
    setEditing(null);
    setName('');
    setUrl('https://');
    setCategory(filter !== 'All' && filter !== 'Favorites' ? filter : 'Code');
    setIcon('globe');
    setOpenInNewTab(defaultOpenInNewTab);
    setFavorite(filter === 'Favorites');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (item: ShortcutItem) => {
    setEditing(item);
    setName(item.name);
    setUrl(item.url);
    setCategory(item.category);
    setIcon(item.icon);
    setOpenInNewTab(item.openInNewTab);
    setFavorite(item.favorite);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim()) {
      setFormError('Please enter a shortcut name.');
      return;
    }

    const candidateUrl = url.trim().match(/^https?:\/\//i) ? url.trim() : `https://${url.trim()}`;
    if (!isSafeHttpUrl(candidateUrl)) {
      setFormError('Please enter a valid http:// or https:// URL.');
      return;
    }

    try {
      if (editing) {
        await updateShortcut(editing.id, {
          name: name.trim(),
          url: candidateUrl,
          category,
          icon,
          openInNewTab,
          favorite,
        });
      } else {
        await addShortcut({
          name: name.trim(),
          url: candidateUrl,
          category,
          icon,
          openInNewTab,
          favorite,
        });
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save shortcut.');
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id || !canDrag) return;
    const oldIndex = shortcuts.findIndex((s) => s.id === active.id);
    const newIndex = shortcuts.findIndex((s) => s.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const nextOrder = arrayMove(shortcuts, oldIndex, newIndex);
    void reorderShortcuts(nextOrder);
  };

  return (
    <section aria-label="Quick Access shortcuts" className="mx-auto w-full max-w-4xl space-y-2.5">
      {/* Header row with minimal category tabs + collapse/expand control */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Shortcut categories">
          {(['All', 'Favorites', ...availableCategories] as FilterTab[]).map((tab) => {
            const active = filter === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setFilter(tab);
                  setExpanded(false);
                }}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'ds-glass text-[var(--text-primary)] shadow-sm'
                    : 'ds-hero-sub text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
                }`}
              >
                {translateShortcutCategory(tab, lang)}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          {hasOverflow && (
            <button
              type="button"
              onClick={() => {
                const isExpanded = !shortcutsCollapsed || expanded;
                const nextCollapsed = isExpanded;
                setExpanded(!nextCollapsed);
                void updatePreferences({ shortcutsCollapsed: nextCollapsed });
              }}
              className="ds-glass inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
            >
              {!shortcutsCollapsed || expanded ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" />
                  <span>{copy.collapseShortcuts}</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" />
                  <span>{copy.expandShortcuts(filteredShortcuts.length)}</span>
                </>
              )}
            </button>
          )}
          {shortcuts.length === 0 && (
            <Button size="sm" variant="ghost" onClick={() => setResetConfirmOpen(true)}>
              <RotateCcw className="h-3.5 w-3.5" />
              {copy.restoreDefaults}
            </Button>
          )}
          <button
            type="button"
            onClick={openAddModal}
            className="ds-glass inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]/45 cursor-pointer transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            {copy.addShortcut}
          </button>
        </div>
      </div>

      {/* Shortcuts Grid */}
      {displayedShortcuts.length === 0 ? (
        <div className="ds-glass rounded-xl border-dashed px-4 py-6 text-center">
          <p className="text-xs text-[var(--text-secondary)]">
            {copy.noShortcutsYet}
          </p>
          <Button size="sm" variant="secondary" className="mt-3" onClick={openAddModal}>
            <Plus className="h-3.5 w-3.5" />
            {copy.addShortcut}
          </Button>
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={displayedShortcuts.map((s) => s.id)} strategy={rectSortingStrategy}>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {displayedShortcuts.map((item) => (
                <SortableShortcutTile
                  key={item.id}
                  shortcut={item}
                  canDrag={canDrag}
                  defaultOpenInNewTab={defaultOpenInNewTab}
                  onEdit={openEditModal}
                  onToggleFavorite={(s) =>
                    void updateShortcut(s.id, { favorite: !s.favorite })
                  }
                  onDelete={setDeleteTarget}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {/* Add / Edit Shortcut Modal */}
      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editing ? 'Edit Shortcut' : 'Add Shortcut'}
        description="Shortcuts are stored locally in IndexedDB and work offline."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-xs">
              <span className="text-[var(--text-secondary)]">Name</span>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. GitHub"
                className="mt-1"
              />
            </label>
            <label className="text-xs">
              <span className="text-[var(--text-secondary)]">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ShortcutCategory)}
                className="mt-1 h-9 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 text-xs text-[var(--text-primary)]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block text-xs">
            <span className="text-[var(--text-secondary)]">URL</span>
            <Input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://github.com"
              className="mt-1 font-mono text-xs"
            />
          </label>

          <div className="space-y-1.5">
            <span className="text-xs text-[var(--text-secondary)]">Icon</span>
            <div className="grid grid-cols-5 gap-1.5 max-h-36 overflow-y-auto rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-2">
              {SHORTCUT_ICON_OPTIONS.map((opt) => {
                const selected = icon === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    title={opt.label}
                    aria-label={`Select ${opt.label} icon`}
                    onClick={() => setIcon(opt.value)}
                    className={`flex h-9 items-center justify-center rounded-lg border cursor-pointer transition-colors ${
                      selected
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15'
                        : 'border-transparent hover:bg-[var(--bg-card)]'
                    }`}
                  >
                    <ShortcutIcon icon={opt.value} name={name} className="h-4 w-4" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={openInNewTab}
                onChange={(e) => setOpenInNewTab(e.target.checked)}
              />
              Open in new tab
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={favorite}
                onChange={(e) => setFavorite(e.target.checked)}
              />
              Pin as favorite
            </label>
          </div>

          {formError && (
            <p role="alert" className="text-xs text-[var(--status-error)]">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editing ? 'Save Changes' : 'Add Shortcut'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Remove "${deleteTarget?.name ?? 'shortcut'}"?`}
        description="You can add it back anytime or restore default shortcuts."
        confirmLabel="Remove"
        danger
        onConfirm={() => (deleteTarget ? deleteShortcut(deleteTarget.id) : Promise.resolve())}
      />

      <ConfirmDialog
        open={resetConfirmOpen}
        onOpenChange={setResetConfirmOpen}
        title="Restore Default Shortcuts?"
        description="This replaces your current Quick Access grid with the 12 default developer links."
        confirmLabel="Restore Defaults"
        onConfirm={resetDefaultShortcuts}
      />
    </section>
  );
};
