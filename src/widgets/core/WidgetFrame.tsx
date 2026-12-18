import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  EyeOff,
  GripVertical,
  Lock,
  Maximize2,
  MoreHorizontal,
  RefreshCw,
  Settings2,
  Trash2,
  Unlock,
} from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { IconResolver } from '@/src/components/ui/IconResolver';
import type { WidgetDefinition, WidgetInstance, WidgetSize } from '@/src/types';

interface WidgetFrameProps {
  definition: WidgetDefinition;
  instance: WidgetInstance;
  isEditing: boolean;
  onRefresh?: () => void;
  onConfigure: () => void;
  onRemove: () => void;
  onToggleLock: () => void;
  onToggleHide: () => void;
  onDuplicate: () => void;
  onResize: (size: WidgetSize) => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  dragHandleProps?: React.HTMLAttributes<HTMLButtonElement>;
  children: React.ReactNode;
}

const SIZE_OPTIONS: Array<{ label: string; size: WidgetSize }> = [
  { label: 'Small (1×1)', size: { w: 1, h: 1 } },
  { label: 'Wide (2×1)', size: { w: 2, h: 1 } },
  { label: 'Tall (1×2)', size: { w: 1, h: 2 } },
  { label: 'Large (2×2)', size: { w: 2, h: 2 } },
];

export const WidgetFrame: React.FC<WidgetFrameProps> = ({
  definition,
  instance,
  isEditing,
  onRefresh,
  onConfigure,
  onRemove,
  onToggleLock,
  onToggleHide,
  onDuplicate,
  onResize,
  onMoveUp,
  onMoveDown,
  canMoveUp = true,
  canMoveDown = true,
  dragHandleProps,
  children,
}) => {
  const displayTitle = instance.title?.trim() || definition.name;
  const maxW = definition.maxSize?.w ?? 2;
  const maxH = definition.maxSize?.h ?? 2;

  const isSizeAllowed = (s: WidgetSize) =>
    s.w >= definition.minSize.w &&
    s.h >= definition.minSize.h &&
    s.w <= maxW &&
    s.h <= maxH;

  return (
    <section
      aria-label={displayTitle}
      className={`group relative flex h-full flex-col rounded-[var(--radius-card)] border bg-[var(--bg-card)] transition-colors duration-150 ${
        isEditing
          ? 'border-[var(--accent-primary)]/50 ring-1 ring-[var(--accent-primary)]/20'
          : 'border-[var(--border-default)] hover:border-[var(--border-default)]'
      }`}
      style={{ opacity: 'var(--card-opacity)' }}
    >
      <header className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-3.5">
        <div className="flex min-w-0 items-center gap-2">
          {isEditing && !instance.locked && (
            <button
              type="button"
              {...dragHandleProps}
              aria-label={`Drag ${displayTitle}`}
              className="cursor-grab active:cursor-grabbing rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] touch-none"
            >
              <GripVertical className="h-3.5 w-3.5" />
            </button>
          )}
          <IconResolver name={definition.icon} className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
          <h3 className="truncate font-display text-sm font-semibold text-[var(--text-primary)]">
            {displayTitle}
          </h3>
          {instance.locked && (
            <Lock className="h-3 w-3 shrink-0 text-[var(--text-muted)]" aria-label="Locked widget" />
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {definition.usesExternalApi && onRefresh && !isEditing && (
            <button
              type="button"
              onClick={onRefresh}
              title="Refresh widget data"
              aria-label={`Refresh ${displayTitle}`}
              className="rounded-[var(--radius-control)] p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          )}

          {isEditing && !instance.locked && onMoveUp && onMoveDown && (
            <div className="flex items-center">
              <button
                type="button"
                onClick={onMoveUp}
                disabled={!canMoveUp}
                title="Move widget earlier"
                aria-label={`Move ${displayTitle} earlier`}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onMoveDown}
                disabled={!canMoveDown}
                title="Move widget later"
                aria-label={`Move ${displayTitle} later`}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {isEditing && (
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  title="Resize widget"
                  aria-label={`Resize ${displayTitle}`}
                  className="flex items-center gap-1 rounded-[var(--radius-control)] px-2 py-1 text-xs font-mono text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Maximize2 className="h-3 w-3" />
                  <span>
                    {instance.size.w}×{instance.size.h}
                  </span>
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  sideOffset={4}
                  className="z-50 min-w-[150px] rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-1 shadow-xl"
                >
                  {SIZE_OPTIONS.filter((opt) => isSizeAllowed(opt.size)).map((opt) => {
                    const active =
                      opt.size.w === instance.size.w && opt.size.h === instance.size.h;
                    return (
                      <DropdownMenu.Item
                        key={opt.label}
                        disabled={instance.locked}
                        onSelect={() => onResize(opt.size)}
                        className={`flex cursor-pointer items-center justify-between rounded px-2.5 py-1.5 text-xs outline-none ${
                          active
                            ? 'bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] font-medium'
                            : 'text-[var(--text-primary)] hover:bg-[var(--bg-card)]'
                        }`}
                      >
                        <span>{opt.label}</span>
                      </DropdownMenu.Item>
                    );
                  })}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          )}

          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button
                type="button"
                aria-label={`${displayTitle} options`}
                className="rounded-[var(--radius-control)] p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                sideOffset={4}
                className="z-50 min-w-[172px] rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-1 shadow-xl"
              >
                <DropdownMenu.Item
                  onSelect={onConfigure}
                  className="flex cursor-pointer items-center gap-2 rounded px-2.5 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--bg-card)] outline-none"
                >
                  <Settings2 className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                  Configure Widget
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  onSelect={onToggleLock}
                  className="flex cursor-pointer items-center gap-2 rounded px-2.5 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--bg-card)] outline-none"
                >
                  {instance.locked ? (
                    <>
                      <Unlock className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                      Unlock Widget
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                      Lock Position
                    </>
                  )}
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  onSelect={onDuplicate}
                  className="flex cursor-pointer items-center gap-2 rounded px-2.5 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--bg-card)] outline-none"
                >
                  <Copy className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                  Duplicate
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  onSelect={onToggleHide}
                  className="flex cursor-pointer items-center gap-2 rounded px-2.5 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--bg-card)] outline-none"
                >
                  <EyeOff className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                  Hide Widget
                </DropdownMenu.Item>
                <DropdownMenu.Separator className="my-1 h-px bg-[var(--border-subtle)]" />
                <DropdownMenu.Item
                  disabled={instance.locked}
                  onSelect={onRemove}
                  className="flex cursor-pointer items-center gap-2 rounded px-2.5 py-1.5 text-xs text-[var(--status-error)] hover:bg-[var(--status-error)]/10 outline-none disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto p-3.5">{children}</div>
    </section>
  );
};
