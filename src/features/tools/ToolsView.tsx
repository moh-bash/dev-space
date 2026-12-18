import React from 'react';
import { useAppStore } from '@/src/stores/appStore';
import { CodeTools } from './CodeTools';
import { EncodingTools, GeneratorTools } from './EncodingGeneratorsTools';
import { ColorTools, CssTools } from './CssColorTools';

const TOOL_CATEGORIES = [
  { id: 'code', label: 'Code & Text' },
  { id: 'encoding', label: 'Encoding' },
  { id: 'generators', label: 'Generators' },
  { id: 'css', label: 'CSS' },
  { id: 'colors', label: 'Colors & Contrast' },
] as const;

export const ToolsView: React.FC = () => {
  const activeToolsTab = useAppStore((s) => s.activeToolsTab);
  const setActiveToolsTab = useAppStore((s) => s.setActiveToolsTab);

  const currentTab = TOOL_CATEGORIES.some((c) => c.id === activeToolsTab) ? activeToolsTab : 'code';

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">Developer Tools</h1>
        <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
          Offline-ready local utilities for formatting, encoding, generation, CSS, and color accessibility.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-1 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] p-1 w-fit">
        {TOOL_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveToolsTab(cat.id)}
            className={`rounded-[calc(var(--radius-control)-2px)] px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              currentTab === cat.id
                ? 'bg-[var(--bg-card)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {currentTab === 'code' && <CodeTools />}
      {currentTab === 'encoding' && <EncodingTools />}
      {currentTab === 'generators' && <GeneratorTools />}
      {currentTab === 'css' && <CssTools />}
      {currentTab === 'colors' && <ColorTools />}
    </div>
  );
};
