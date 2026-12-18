import React, { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { snippetRepo } from '@/src/database/repositories';
import { EmptyState } from '@/src/components/ui/Primitives';
import type { SnippetItem, WidgetProps } from '@/src/types';

export const SavedSnippetsWidget: React.FC<WidgetProps> = ({ onNavigate }) => {
  const [snippets, setSnippets] = useState<SnippetItem[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    void snippetRepo.list().then(setSnippets);
  }, []);

  const handleCopy = async (item: SnippetItem) => {
    await navigator.clipboard.writeText(item.code);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  if (snippets.length === 0) {
    return (
      <EmptyState
        title="No saved snippets"
        description="Store reusable code snippets in your Library."
        action={
          onNavigate ? (
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
            >
              Open Library
            </button>
          ) : undefined
        }
      />
    );
  }

  return (
    <div className="space-y-2 overflow-y-auto">
      {snippets.slice(0, 5).map((snip) => (
        <div
          key={snip.id}
          className="rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 p-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-[var(--text-primary)]">{snip.title}</p>
              <p className="text-[11px] text-[var(--text-muted)]">{snip.language}</p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopy(snip)}
              aria-label={`Copy ${snip.title}`}
              className="flex h-7 items-center gap-1 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-card)] px-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {copiedId === snip.id ? (
                <>
                  <Check className="h-3 w-3 text-[var(--status-success)]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <pre className="mt-2 max-h-20 overflow-hidden rounded bg-[var(--bg-main)] p-2 font-mono text-[11px] text-[var(--text-secondary)]">
            <code>{snip.code}</code>
          </pre>
        </div>
      ))}
    </div>
  );
};
