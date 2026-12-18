import React, { useState } from 'react';
import { ExternalLink, Plus, Trash2 } from 'lucide-react';
import { sanitizeExternalUrl } from '@/src/lib/security';
import type { WidgetProps } from '@/src/types';

export interface QuickLinkEntry {
  id: string;
  label: string;
  url: string;
}

export interface QuickLinksSettings extends Record<string, unknown> {
  links?: QuickLinkEntry[];
}

const DEFAULT_QUICK_LINKS: QuickLinkEntry[] = [
  { id: 'ql_1', label: 'GitHub', url: 'https://github.com' },
  { id: 'ql_2', label: 'Stack Overflow', url: 'https://stackoverflow.com' },
  { id: 'ql_3', label: 'npm', url: 'https://www.npmjs.com' },
  { id: 'ql_4', label: 'Can I Use', url: 'https://caniuse.com' },
];

export const QuickLinksWidget: React.FC<WidgetProps<QuickLinksSettings>> = ({
  settings,
  onUpdateSettings,
}) => {
  const links = Array.isArray(settings.links) && settings.links.length > 0 ? settings.links : DEFAULT_QUICK_LINKS;
  const [adding, setAdding] = useState(false);
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !url.trim()) return;
    const next: QuickLinkEntry[] = [
      ...links,
      { id: `ql_${Date.now()}`, label: label.trim(), url: sanitizeExternalUrl(url) },
    ];
    onUpdateSettings({ links: next });
    setLabel('');
    setUrl('');
    setAdding(false);
  };

  const handleRemove = (id: string) => {
    onUpdateSettings({ links: links.filter((l) => l.id !== id) });
  };

  return (
    <div className="flex h-full flex-col gap-2.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[var(--text-muted)]">{links.length} links</span>
        <button
          type="button"
          onClick={() => setAdding(!adding)}
          className="flex items-center gap-1 font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
        >
          <Plus className="h-3 w-3" />
          {adding ? 'Cancel' : 'Add'}
        </button>
      </div>

      {adding && (
        <form onSubmit={handleAdd} className="space-y-1.5">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Label (e.g. Vercel)"
            className="h-7 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs text-[var(--text-primary)]"
          />
          <div className="flex gap-1.5">
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="h-7 min-w-0 flex-1 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs text-[var(--text-primary)]"
            />
            <button
              type="submit"
              className="h-7 rounded-[var(--radius-control)] bg-[var(--accent-primary)] px-2.5 text-xs font-medium text-white cursor-pointer"
            >
              Add
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-2 gap-1.5 overflow-y-auto">
        {links.map((link) => (
          <div
            key={link.id}
            className="group/ql flex items-center justify-between gap-1 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 px-2.5 py-2 hover:border-[var(--border-default)]"
          >
            <a
              href={sanitizeExternalUrl(link.url)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-w-0 flex-1 items-center gap-1.5 text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
            >
              <span className="truncate">{link.label}</span>
              <ExternalLink className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
            </a>
            <button
              type="button"
              onClick={() => handleRemove(link.id)}
              aria-label={`Remove ${link.label}`}
              className="opacity-0 group-hover/ql:opacity-100 text-[var(--text-muted)] hover:text-[var(--status-error)] cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
