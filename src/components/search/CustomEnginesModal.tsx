import React, { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useAppStore } from '@/src/stores/appStore';
import { validateSearchUrlTemplate } from '@/src/lib/searchEngines';
import { Button, Input, Modal } from '@/src/components/ui/Primitives';
import type { CustomSearchEngineRecord } from '@/src/types';

interface CustomEnginesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CustomEnginesModal: React.FC<CustomEnginesModalProps> = ({
  open,
  onOpenChange,
}) => {
  const customSearchEngines = useAppStore((s) => s.customSearchEngines);
  const defaultSearchEngineId = useAppStore((s) => s.preferences.defaultSearchEngineId);
  const addCustomSearchEngine = useAppStore((s) => s.addCustomSearchEngine);
  const updateCustomSearchEngine = useAppStore((s) => s.updateCustomSearchEngine);
  const deleteCustomSearchEngine = useAppStore((s) => s.deleteCustomSearchEngine);
  const setDefaultSearchEngine = useAppStore((s) => s.setDefaultSearchEngine);

  const [name, setName] = useState('');
  const [shortLabel, setShortLabel] = useState('');
  const [urlTemplate, setUrlTemplate] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const resetForm = () => {
    setName('');
    setShortLabel('');
    setUrlTemplate('');
    setEditingId(null);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Please enter a name for the search engine.');
      return;
    }

    const validation = validateSearchUrlTemplate(urlTemplate);
    if (!validation.valid) {
      setError(validation.reason ?? 'Invalid search URL template.');
      return;
    }

    try {
      if (editingId) {
        await updateCustomSearchEngine(editingId, {
          name: name.trim(),
          shortLabel: shortLabel.trim() || name.trim(),
          urlTemplate: urlTemplate.trim(),
        });
      } else {
        await addCustomSearchEngine({
          name: name.trim(),
          shortLabel: shortLabel.trim() || name.trim(),
          urlTemplate: urlTemplate.trim(),
        });
      }
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save search engine.');
    }
  };

  const startEdit = (engine: CustomSearchEngineRecord) => {
    setEditingId(engine.id);
    setName(engine.name);
    setShortLabel(engine.shortLabel);
    setUrlTemplate(engine.urlTemplate);
    setError(null);
  };

  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        if (!next) resetForm();
        onOpenChange(next);
      }}
      title="Custom Search Engines"
      description="Add HTTPS search engines using the {query} placeholder. Saved locally in IndexedDB."
      maxWidth="max-w-lg"
    >
      <div className="space-y-5">
        <form onSubmit={handleSubmit} className="space-y-3 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-xs">
              <span className="text-[var(--text-secondary)]">Engine Name</span>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. GitHub Code, MDN, Kagi"
                className="mt-1"
              />
            </label>
            <label className="text-xs">
              <span className="text-[var(--text-secondary)]">Short Label (optional)</span>
              <Input
                value={shortLabel}
                onChange={(e) => setShortLabel(e.target.value)}
                placeholder="e.g. GitHub"
                maxLength={14}
                className="mt-1"
              />
            </label>
          </div>
          <label className="block text-xs">
            <span className="text-[var(--text-secondary)]">Search URL Template (HTTPS)</span>
            <Input
              value={urlTemplate}
              onChange={(e) => setUrlTemplate(e.target.value)}
              placeholder="https://github.com/search?q={query}"
              className="mt-1 font-mono text-xs"
            />
          </label>
          {error && (
            <p role="alert" className="text-xs text-[var(--status-error)]">
              {error}
            </p>
          )}
          <div className="flex items-center justify-end gap-2">
            {editingId && (
              <Button type="button" size="sm" variant="ghost" onClick={resetForm}>
                <X className="h-3.5 w-3.5" />
                Cancel Edit
              </Button>
            )}
            <Button type="submit" size="sm" variant="primary">
              {editingId ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Update Engine
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  Add Engine
                </>
              )}
            </Button>
          </div>
        </form>

        <div className="space-y-2">
          <p className="text-xs font-medium text-[var(--text-secondary)]">
            Saved Custom Engines ({customSearchEngines.length})
          </p>
          {customSearchEngines.length === 0 ? (
            <p className="rounded-[var(--radius-control)] border border-dashed border-[var(--border-default)] py-5 text-center text-xs text-[var(--text-muted)]">
              No custom engines yet. Add MDN, GitHub Search, Stack Overflow, or any HTTPS search endpoint.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-card)]">
              {customSearchEngines.map((eng) => {
                const isDefault = defaultSearchEngineId === eng.id;
                return (
                  <div key={eng.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                        {eng.name}
                      </p>
                      <p className="truncate font-mono text-[11px] text-[var(--text-muted)]">
                        {eng.urlTemplate}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void setDefaultSearchEngine(eng.id)}
                        className={`rounded px-2 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
                          isDefault
                            ? 'bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {isDefault ? 'Default' : 'Set Default'}
                      </button>
                      <button
                        type="button"
                        aria-label={`Edit ${eng.name}`}
                        onClick={() => startEdit(eng)}
                        className="rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${eng.name}`}
                        onClick={() => void deleteCustomSearchEngine(eng.id)}
                        className="rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--status-error)]/10 hover:text-[var(--status-error)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
