import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Bookmark,
  Code2,
  Compass,
  ExternalLink,
  FileText,
  Layers,
  Palette,
  Plus,
  Search,
  Settings,
  Terminal,
  Wrench,
} from 'lucide-react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { bookmarkRepo, noteRepo, snippetRepo } from '@/src/database/repositories';
import { sanitizeExternalUrl } from '@/src/lib/security';
import { isCommandPaletteShortcut } from '@/src/lib/keyboard';
import { useAppStore } from '@/src/stores/appStore';
import { WIDGET_REGISTRY } from '@/src/widgets/core/registry';
import type { AppSection, BookmarkItem, NoteItem, SnippetItem, ThemeId } from '@/src/types';

interface PaletteAction {
  id: string;
  group: string;
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  run: () => void | Promise<void>;
}

export const CommandPalette: React.FC = () => {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    setSection,
    setActiveToolsTab,
    workspaces,
    switchWorkspace,
    addWidgetToActiveWorkspace,
    updatePreferences,
    preferences,
    addToast,
  } = useAppStore();

  const isAr = (preferences.language ?? 'en') === 'ar';

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [snippets, setSnippets] = useState<SnippetItem[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isCommandPaletteShortcut(e)) {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  useEffect(() => {
    if (!commandPaletteOpen) return;
    setQuery('');
    setSelectedIndex(0);
    void Promise.all([bookmarkRepo.list(), snippetRepo.list(), noteRepo.list()]).then(
      ([b, s, n]) => {
        setBookmarks(b);
        setSnippets(s);
        setNotes(n);
      },
    );
    setTimeout(() => inputRef.current?.focus(), 10);
  }, [commandPaletteOpen]);

  const actions = useMemo<PaletteAction[]>(() => {
    const items: PaletteAction[] = [];

    const navTargets: Array<{ section: AppSection; label: string; icon: React.ReactNode }> = [
      {
        section: 'my-space',
        label: isAr ? 'الانتقال إلى صفحة البداية' : 'Go to My Space',
        icon: <Layers className="h-4 w-4" />,
      },
      {
        section: 'developer-hub',
        label: isAr ? 'الانتقال إلى مركز المطورين' : 'Go to Developer Hub',
        icon: <Compass className="h-4 w-4" />,
      },
      {
        section: 'tools',
        label: isAr ? 'الانتقال إلى الأدوات' : 'Go to Tools',
        icon: <Wrench className="h-4 w-4" />,
      },
      {
        section: 'api-explorer',
        label: isAr ? 'الانتقال إلى مستكشف API' : 'Go to API Explorer',
        icon: <Terminal className="h-4 w-4" />,
      },
      {
        section: 'library',
        label: isAr ? 'الانتقال إلى المكتبة' : 'Go to Library',
        icon: <Bookmark className="h-4 w-4" />,
      },
      {
        section: 'activity-watch',
        label: isAr ? 'الانتقال إلى لوحة ActivityWatch' : 'Go to ActivityWatch',
        icon: <Activity className="h-4 w-4" />,
      },
      {
        section: 'widget-studio',
        label: isAr ? 'الانتقال إلى استوديو الويدجت' : 'Go to Widget Studio',
        icon: <Plus className="h-4 w-4" />,
      },
      {
        section: 'settings',
        label: isAr ? 'الانتقال إلى الإعدادات' : 'Go to Settings',
        icon: <Settings className="h-4 w-4" />,
      },
    ];

    for (const nav of navTargets) {
      items.push({
        id: `nav:${nav.section}`,
        group: isAr ? 'التنقل' : 'Navigation',
        title: nav.label,
        icon: nav.icon,
        run: () => setSection(nav.section),
      });
    }

    for (const ws of workspaces) {
      items.push({
        id: `ws:${ws.id}`,
        group: 'Workspaces',
        title: `Switch to ${ws.name}`,
        subtitle: ws.description,
        icon: <Layers className="h-4 w-4 text-[var(--accent-cyan)]" />,
        run: async () => {
          await switchWorkspace(ws.id);
          setSection('my-space');
        },
      });
    }

    const toolTabs = [
      { id: 'code', label: 'Open JSON, Markdown, Regex & Diff Tools' },
      { id: 'encoding', label: 'Open Base64, URL & HTML Encoders' },
      { id: 'generators', label: 'Open UUID, Random String & Timestamp Tools' },
      { id: 'css', label: 'Open CSS Gradient, Shadow & Radius Tools' },
      { id: 'colors', label: 'Open Color Picker & Contrast Checker' },
    ];
    for (const tt of toolTabs) {
      items.push({
        id: `tool:${tt.id}`,
        group: 'Tools',
        title: tt.label,
        icon: <Wrench className="h-4 w-4" />,
        run: () => {
          setActiveToolsTab(tt.id);
          setSection('tools');
        },
      });
    }

    for (const def of WIDGET_REGISTRY) {
      items.push({
        id: `widget:${def.id}`,
        group: 'Add Widget',
        title: `Add ${def.name}`,
        subtitle: def.description,
        icon: <Plus className="h-4 w-4 text-[var(--accent-primary)]" />,
        run: async () => {
          await addWidgetToActiveWorkspace(def.id, def.defaultSize, def.defaultSettings);
          setSection('my-space');
        },
      });
    }

    const themes: Array<{ id: ThemeId; label: string }> = [
      { id: 'dark-premium', label: 'Theme: Dark Premium' },
      { id: 'midnight-blue', label: 'Theme: Midnight Blue' },
      { id: 'graphite', label: 'Theme: Graphite' },
      { id: 'light', label: 'Theme: Light' },
    ];
    for (const t of themes) {
      items.push({
        id: `theme:${t.id}`,
        group: 'Appearance',
        title: t.label,
        icon: <Palette className="h-4 w-4" />,
        run: () => updatePreferences({ theme: t.id }),
      });
    }

    for (const bm of bookmarks) {
      items.push({
        id: `bm:${bm.id}`,
        group: 'Bookmarks',
        title: bm.title,
        subtitle: bm.url,
        icon: <ExternalLink className="h-4 w-4" />,
        run: () => {
          window.open(sanitizeExternalUrl(bm.url), '_blank', 'noopener,noreferrer');
        },
      });
    }

    for (const snip of snippets) {
      items.push({
        id: `snip:${snip.id}`,
        group: 'Snippets',
        title: `Copy snippet: ${snip.title}`,
        subtitle: snip.language,
        icon: <Code2 className="h-4 w-4 text-[var(--accent-cyan)]" />,
        run: async () => {
          await navigator.clipboard.writeText(snip.code);
          addToast({ title: 'Snippet copied', description: snip.title, variant: 'success' });
        },
      });
    }

    for (const note of notes) {
      items.push({
        id: `note:${note.id}`,
        group: 'Notes',
        title: note.title,
        subtitle: note.content.slice(0, 70),
        icon: <FileText className="h-4 w-4" />,
        run: () => setSection('library'),
      });
    }

    return items;
  }, [
    isAr,
    workspaces,
    bookmarks,
    snippets,
    notes,
    setSection,
    setActiveToolsTab,
    switchWorkspace,
    addWidgetToActiveWorkspace,
    updatePreferences,
    addToast,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions.slice(0, 14);
    return actions
      .filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.group.toLowerCase().includes(q) ||
          (a.subtitle?.toLowerCase().includes(q) ?? false),
      )
      .slice(0, 18);
  }, [actions, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const execute = async (action: PaletteAction) => {
    setCommandPaletteOpen(false);
    await action.run();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === 'Enter' && filtered[selectedIndex]) {
      e.preventDefault();
      void execute(filtered[selectedIndex]);
    }
  };

  return (
    <DialogPrimitive.Root open={commandPaletteOpen} onOpenChange={setCommandPaletteOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px]" />
        <DialogPrimitive.Content
          onKeyDown={handleKeyDown}
          aria-label="Global Command Palette"
          className="fixed left-1/2 top-[14%] z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-2xl focus:outline-none"
        >
          <DialogPrimitive.Title className="sr-only">Command Palette</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">
            Search pages, workspaces, widgets, tools, themes, bookmarks, and snippets.
          </DialogPrimitive.Description>

          <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
            <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isAr
                  ? 'اكتب أمراً أو اسم صفحة أو ويدجت أو ابحث في مكتبتك...'
                  : 'Type a command, widget, workspace, or search your Library...'
              }
              className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            <kbd className="rounded border border-[var(--border-default)] bg-[var(--bg-secondary)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
              ESC
            </kbd>
          </div>

          <div role="listbox" aria-label="Matching commands" className="max-h-80 overflow-y-auto p-2">
            {filtered.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--text-muted)]">
                {isAr ? 'لا توجد أوامر أو عناصر مطابقة.' : 'No matching commands or saved items.'}
              </p>
            ) : (
              filtered.map((action, idx) => {
                const active = idx === selectedIndex;
                return (
                  <button
                    key={action.id}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={() => void execute(action)}
                    className={`flex w-full items-center justify-between gap-3 rounded-[var(--radius-control)] px-3 py-2 text-start cursor-pointer ${
                      active ? 'bg-[var(--accent-primary)]/15' : 'hover:bg-[var(--bg-card)]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="shrink-0 text-[var(--text-secondary)]">{action.icon}</span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                          {action.title}
                        </p>
                        {action.subtitle && (
                          <p className="truncate text-[11px] text-[var(--text-muted)]">
                            {action.subtitle}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="shrink-0 text-[11px] text-[var(--text-muted)]">
                      {action.group}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};
