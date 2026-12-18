import React, { useEffect, useState } from 'react';
import { Plus, Save } from 'lucide-react';
import { noteRepo } from '@/src/database/repositories';
import { formatDistanceToNow } from 'date-fns';
import type { NoteItem, WidgetProps } from '@/src/types';

export const QuickNotesWidget: React.FC<WidgetProps> = () => {
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [savedLabel, setSavedLabel] = useState('');

  const loadNotes = async () => {
    const list = await noteRepo.list();
    setNotes(list);
    if (list.length > 0) {
      const target = list.find((n) => n.id === activeId) ?? list[0];
      setActiveId(target.id);
      setTitle(target.title);
      setContent(target.content);
      setSavedLabel(formatDistanceToNow(target.updatedAt, { addSuffix: true }));
    }
  };

  useEffect(() => {
    void loadNotes();
  }, []);

  const handleSelect = (id: string) => {
    const note = notes.find((n) => n.id === id);
    if (!note) return;
    setActiveId(note.id);
    setTitle(note.title);
    setContent(note.content);
    setSavedLabel(formatDistanceToNow(note.updatedAt, { addSuffix: true }));
  };

  const handleCreate = async () => {
    const created = await noteRepo.create({
      title: `Scratchpad ${notes.length + 1}`,
      content: '',
    });
    const list = await noteRepo.list();
    setNotes(list);
    setActiveId(created.id);
    setTitle(created.title);
    setContent(created.content);
    setSavedLabel('just now');
  };

  const handleSave = async (nextTitle: string, nextContent: string) => {
    if (!activeId) return;
    await noteRepo.update(activeId, { title: nextTitle, content: nextContent });
    setSavedLabel('saved');
    const list = await noteRepo.list();
    setNotes(list);
  };

  return (
    <div className="flex h-full flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <select
          value={activeId}
          onChange={(e) => handleSelect(e.target.value)}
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
          onClick={() => void handleSave(title, content)}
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
          setTitle(e.target.value);
          void handleSave(e.target.value, content);
        }}
        placeholder="Note title..."
        aria-label="Note title"
        className="border-b border-[var(--border-subtle)] bg-transparent pb-1 text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
      />

      <textarea
        value={content}
        onChange={(e) => {
          setContent(e.target.value);
          void handleSave(title, e.target.value);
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
