import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { WidgetProps } from '@/src/types';

interface CheatSheetSettings extends Record<string, unknown> {
  topic?: 'git' | 'docker' | 'http' | 'regex';
}

const SHEETS: Record<
  NonNullable<CheatSheetSettings['topic']>,
  { label: string; items: Array<{ cmd: string; note: string }> }
> = {
  git: {
    label: 'Git',
    items: [
      { cmd: 'git switch -c feat/name', note: 'Create and switch to new branch' },
      { cmd: 'git rebase -i HEAD~3', note: 'Interactive squash/reorder last 3 commits' },
      { cmd: 'git stash push -u -m "wip"', note: 'Stash tracked and untracked files' },
      { cmd: 'git log --oneline --graph -n 10', note: 'Compact commit graph' },
    ],
  },
  docker: {
    label: 'Docker',
    items: [
      { cmd: 'docker compose up -d --build', note: 'Rebuild and run services detached' },
      { cmd: 'docker ps --format "table {{.Names}}\t{{.Status}}"', note: 'Clean container status table' },
      { cmd: 'docker system prune -af', note: 'Remove unused images and build cache' },
      { cmd: 'docker logs -f --tail 100 <name>', note: 'Stream recent container logs' },
    ],
  },
  http: {
    label: 'HTTP',
    items: [
      { cmd: '200 OK · 201 Created · 204 No Content', note: 'Standard success responses' },
      { cmd: '400 Bad Request · 401 Unauth · 403 Forbidden', note: 'Client & access errors' },
      { cmd: '409 Conflict · 422 Unprocessable · 429 Rate Limit', note: 'Validation & throttling' },
      { cmd: '502 Bad Gateway · 503 Unavailable', note: 'Upstream / availability errors' },
    ],
  },
  regex: {
    label: 'Regex',
    items: [
      { cmd: '^[a-zA-Z0-9._-]+$', note: 'Alphanumeric slug with dots/dashes' },
      { cmd: '(?=.*\\d)(?=.*[A-Z]).{8,}', note: 'Lookahead for digit + uppercase' },
      { cmd: '\\b\\d{4}-\\d{2}-\\d{2}\\b', note: 'ISO date YYYY-MM-DD' },
      { cmd: '(?:foo|bar)', note: 'Non-capturing alternation group' },
    ],
  },
};

export const CheatSheetsWidget: React.FC<WidgetProps<CheatSheetSettings>> = ({
  settings,
  onUpdateSettings,
}) => {
  const topic = settings.topic ?? 'git';
  const sheet = SHEETS[topic] ?? SHEETS.git;
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const copyCmd = async (cmd: string) => {
    await navigator.clipboard.writeText(cmd);
    setCopiedCmd(cmd);
    setTimeout(() => setCopiedCmd(null), 1200);
  };

  return (
    <div className="flex h-full flex-col gap-2.5">
      <div className="flex items-center gap-1 rounded-[var(--radius-control)] bg-[var(--bg-secondary)] p-0.5 self-start">
        {(Object.keys(SHEETS) as Array<keyof typeof SHEETS>).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => onUpdateSettings({ topic: key })}
            className={`rounded px-2 py-1 text-xs font-medium cursor-pointer transition-colors ${
              topic === key
                ? 'bg-[var(--bg-card)] text-[var(--text-primary)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {SHEETS[key].label}
          </button>
        ))}
      </div>

      <div className="space-y-1.5 overflow-y-auto">
        {sheet.items.map((item) => (
          <div
            key={item.cmd}
            className="flex items-center justify-between gap-2 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 px-2.5 py-2"
          >
            <div className="min-w-0">
              <code className="block truncate font-mono text-xs text-[var(--accent-cyan)]">
                {item.cmd}
              </code>
              <p className="truncate text-[11px] text-[var(--text-secondary)]">{item.note}</p>
            </div>
            <button
              type="button"
              onClick={() => void copyCmd(item.cmd)}
              aria-label={`Copy ${item.cmd}`}
              className="shrink-0 rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {copiedCmd === item.cmd ? (
                <Check className="h-3.5 w-3.5 text-[var(--status-success)]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
