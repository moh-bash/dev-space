import React, { useEffect, useRef, useState } from 'react';
import { Plus, Save } from 'lucide-react';
import { noteRepo } from '@/src/database/repositories';
import { formatDistanceToNow } from 'date-fns';
import { EmptyState } from '@/src/components/ui/Primitives';
import type { NoteItem, WidgetProps } from '@/src/types';

export const QuickNotesWidget: React.FC<WidgetProps> = () => {
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [savedLabel, setSavedLabel] = useState('');
  const [dirty, setDirty] = useState(false);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draftRef = useRef({ id: '', title: '', content: '' });
  draftRef.current = { id: activeId, title, content };

  const flushSave = async (
    targetId = draftRef.current.id,
    nextTitle = draftRef.current.title,
    nextContent = draftRef.current.content,
  ) => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (!targetId) return;
    const trimmedTitle = nextTitle.trim() || 'Untitled Note';
    await noteRepo.update(targetId, { title: trimmedTitle, content: nextContent });
    const now = Date.now();
    setNotes((prev) =>
      prev.map((n) =>
        n.id === targetId ? { ...n, title: trimmedTitle, content: nextContent, updatedAt: now } : n,
      ),
    );
    setDirty(false);
    setSavedLabel('just now');
  };

  useEffect(() => {
    let active = true;
    void noteRepo.list().then((list) => {
      if (!active) return;
      setNotes(list);
      if (list.length > 0) {
        const first = list[0];
        setActiveId(first.id);
        setTitle(first.title);
        setContent(first.content);
        setSavedLabel(formatDistanceToNow(first.updatedAt, { addSuffix: true }));
      }
    });
    return () => {
      active = false;
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const scheduleSave = (id: string, nextTitle: string, nextContent: string) => {
    setDirty(true);
    setSavedLabel('saving...');
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      void flushSave(id, nextTitle, nextContent);
    }, 450);
  };

  const handleSelect = async (id: string) => {
    if (dirty && activeId) {
      await flushSave(activeId, title, content);
    }
    const note = notes.find((n) => n.id === id);
    if (!note) return;
    setActiveId(note.id);
    setTitle(note.title);
    setContent(note.content);
    setDirty(false);
    setSavedLabel(formatDistanceToNow(note.updatedAt, { addSuffix: true }));
  };

  const handleCreate = async () => {
    if (dirty && activeId) {
      await flushSave(activeId, title, content);
    }
    const created = await noteRepo.create({
      title: `Scratchpad ${notes.length + 1}`,
      content: '',
    });
    setNotes((prev) => [created, ...prev]);
    setActiveId(created.id);
    setTitle(created.title);
    setContent(created.content);
    setDirty(false);
    setSavedLabel('just now');
  };

  if (notes.length === 0) {
    return (
      <EmptyState
        title="No notes yet"
        description="Create your first local scratchpad note."
        action={
          <button
            type="button"
            onClick={() => void handleCreate()}
            className="inline-flex h-8 items-center gap-1 rounded-[var(--radius-control)] bg-[var(--accent-primary)] px-3 text-xs font-medium text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New Note
          </button>
        }
      />
    );
  }

  return (
    <div className="flex h-full flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <select
          value={activeId}
          onChange={(e) => void handleSelect(e.target.value)}
          aria-label="Select note"
          className="h-7 min-w-0 flex-1 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs text-[var(--text-primary)] focus:outline-none"
        >
          {notes.map((n) => (
            <option key={n.id} value={n.id}>
              {n.title}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => void handleCreate()}
          title="New note"
          className="flex h-7 items-center gap-1 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <Plus className="h-3 w-3" />
          New
        </button>
        <button
          type="button"
          onClick={() => void flushSave()}
          title="Save note"
          className="flex h-7 items-center gap-1 rounded-[var(--radius-control)] bg-[var(--accent-primary)]/15 px-2 text-xs font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/25 cursor-pointer"
        >
          <Save className="h-3 w-3" />
          Save
        </button>
      </div>

      <input
        type="text"
        value={title}
        onChange={(e) => {
          const val = e.target.value;
          setTitle(val);
          scheduleSave(activeId, val, content);
        }}
        onBlur={() => {
          if (dirty) void flushSave();
        }}
        placeholder="Note title..."
        aria-label="Note title"
        className="border-b border-[var(--border-subtle)] bg-transparent pb-1 text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
      />

      <textarea
        value={content}
        onChange={(e) => {
          const val = e.target.value;
          setContent(val);
          scheduleSave(activeId, title, val);
        }}
        onBlur={() => {
          if (dirty) void flushSave();
        }}
        placeholder="Write notes, architectural thoughts, or commands..."
        aria-label="Quick note content"
        className="min-h-[84px] flex-1 resize-none rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 p-2.5 text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
      />

      <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] tabular-nums">
        <span>{content.length} chars</span>
        <span>Updated {savedLabel || 'locally'}</span>
      </div>
    </div>
  );
};
