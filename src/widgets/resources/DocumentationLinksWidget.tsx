import React, { useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import type { WidgetProps } from '@/src/types';

const DOCS = [
  { name: 'MDN Web Docs', category: 'Web Platform', url: 'https://developer.mozilla.org' },
  { name: 'TypeScript Docs', category: 'Language', url: 'https://www.typescriptlang.org/docs/' },
  { name: 'React Docs', category: 'Frontend', url: 'https://react.dev/reference/react' },
  { name: 'Vite Guide', category: 'Build Tool', url: 'https://vite.dev/guide/' },
  { name: 'Tailwind CSS', category: 'Styling', url: 'https://tailwindcss.com/docs' },
  { name: 'Node.js API', category: 'Runtime', url: 'https://nodejs.org/docs/latest/api/' },
  { name: 'Python Docs', category: 'Language', url: 'https://docs.python.org/3/' },
  { name: 'Rust Book', category: 'Language', url: 'https://doc.rust-lang.org/book/' },
  { name: 'PostgreSQL Docs', category: 'Database', url: 'https://www.postgresql.org/docs/current/' },
  { name: 'Docker Docs', category: 'DevOps', url: 'https://docs.docker.com/' },
];

export const DocumentationLinksWidget: React.FC<WidgetProps> = () => {
  const [query, setQuery] = useState('');
  const filtered = DOCS.filter(
    (d) =>
      d.name.toLowerCase().includes(query.toLowerCase()) ||
      d.category.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="flex h-full flex-col gap-2.5">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[var(--text-muted)]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter official docs..."
          aria-label="Filter documentation links"
          className="h-7 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] pl-8 pr-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 overflow-y-auto">
        {filtered.map((doc) => (
          <a
            key={doc.url}
            href={doc.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between gap-2 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 px-2.5 py-2 hover:border-[var(--accent-primary)]/50 transition-colors"
          >
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-[var(--text-primary)]">{doc.name}</p>
              <p className="text-[11px] text-[var(--text-muted)]">{doc.category}</p>
            </div>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
          </a>
        ))}
      </div>
    </div>
  );
};
