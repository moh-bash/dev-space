import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ArrowRight, Check, ChevronDown, Plus, Search, X } from 'lucide-react';
import { useAppStore } from '@/src/stores/appStore';
import {
  buildSearchUrl,
  BUILT_IN_SEARCH_ENGINES,
  getAllSearchEngines,
  resolveSearchEngine,
  type CustomSearchEngine,
} from '@/src/lib/searchEngines';
import { SearchEngineIcon } from './SearchEngineIcon';
import { CustomEnginesModal } from './CustomEnginesModal';
import { t } from '@/src/lib/i18n';

export const StartSearchBar: React.FC = () => {
  const lang = useAppStore((s) => s.preferences.language ?? 'en');
  const copy = t(lang);
  const customSearchEngineRecords = useAppStore((s) => s.customSearchEngines);
  const defaultSearchEngineId = useAppStore((s) => s.preferences.defaultSearchEngineId);
  const searchOpenInNewTab = useAppStore((s) => s.preferences.searchOpenInNewTab ?? false);
  const setDefaultSearchEngine = useAppStore((s) => s.setDefaultSearchEngine);
  const addToast = useAppStore((s) => s.addToast);

  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const customEngines: CustomSearchEngine[] = useMemo(
    () => customSearchEngineRecords.map((r) => ({ ...r, isCustom: true as const })),
    [customSearchEngineRecords],
  );

  const allEngines = useMemo(() => getAllSearchEngines(customEngines), [customEngines]);
  const activeEngine = useMemo(
    () => resolveSearchEngine(defaultSearchEngineId, customEngines),
    [defaultSearchEngineId, customEngines],
  );

  // Focus search input when user presses '/' outside editable elements
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      inputRef.current?.focus();
      return;
    }

    const url = buildSearchUrl(activeEngine.urlTemplate, trimmed);
    if (!url) {
      addToast({
        title: 'Invalid search engine template',
        description: 'Open Manage engines to check the {query} URL template.',
        variant: 'error',
      });
      return;
    }

    if (searchOpenInNewTab) {
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
    } else {
      window.location.assign(url);
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl">
      <form
        onSubmit={handleSubmit}
        role="search"
        aria-label={copy.searchAria}
        className={`ds-glass group relative flex h-14 items-center gap-2 rounded-2xl px-2 transition-all duration-150 ${
          focused
            ? 'border-[var(--accent-primary)]/80 shadow-[0_0_0_4px_color-mix(in_srgb,var(--accent-primary)_18%,transparent),0_20px_44px_-16px_rgba(0,0,0,0.65)]'
            : 'shadow-[0_14px_36px_-16px_rgba(0,0,0,0.5)] hover:border-[var(--accent-primary)]/40'
        }`}
      >
        {/* Integrated Search Engine Selector */}
        <DropdownMenu.Root open={dropdownOpen} onOpenChange={setDropdownOpen}>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              aria-label={`Search engine: ${activeEngine.name}. Change search engine`}
              className="flex h-10 shrink-0 items-center gap-2 rounded-xl border border-transparent bg-[var(--bg-secondary)]/85 px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-default)] hover:bg-[var(--bg-surface)] cursor-pointer transition-colors"
            >
              <SearchEngineIcon engineId={activeEngine.id} className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline max-w-[88px] truncate">
                {activeEngine.shortLabel}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            </button>
          </DropdownMenu.Trigger>

          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="start"
              sideOffset={10}
              className="z-50 w-64 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-1.5 shadow-2xl"
            >
              <DropdownMenu.Label className="px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                {copy.searchEngineLabel}
              </DropdownMenu.Label>

              {BUILT_IN_SEARCH_ENGINES.map((engine) => {
                const selected = activeEngine.id === engine.id;
                return (
                  <DropdownMenu.Item
                    key={engine.id}
                    onSelect={() => {
                      void setDefaultSearchEngine(engine.id);
                      inputRef.current?.focus();
                    }}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs outline-none transition-colors ${
                      selected
                        ? 'bg-[var(--accent-primary)]/12 text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <SearchEngineIcon engineId={engine.id} className="h-4 w-4 shrink-0" />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[var(--text-primary)]">
                          {engine.name}
                        </p>
                      </div>
                    </div>
                    {selected && <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" />}
                  </DropdownMenu.Item>
                );
              })}

              {customEngines.length > 0 && (
                <>
                  <DropdownMenu.Separator className="my-1.5 h-px bg-[var(--border-subtle)]" />
                  <DropdownMenu.Label className="px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)]">
                    {copy.customEnginesLabel}
                  </DropdownMenu.Label>
                  {customEngines.map((engine) => {
                    const selected = activeEngine.id === engine.id;
                    return (
                      <DropdownMenu.Item
                        key={engine.id}
                        onSelect={() => {
                          void setDefaultSearchEngine(engine.id);
                          inputRef.current?.focus();
                        }}
                        className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs outline-none transition-colors ${
                          selected
                            ? 'bg-[var(--accent-primary)]/12 text-[var(--text-primary)]'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <SearchEngineIcon engineId={engine.id} className="h-4 w-4 shrink-0" />
                          <span className="truncate font-medium text-[var(--text-primary)]">
                            {engine.name}
                          </span>
                        </div>
                        {selected && <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" />}
                      </DropdownMenu.Item>
                    );
                  })}
                </>
              )}

              <DropdownMenu.Separator className="my-1.5 h-px bg-[var(--border-subtle)]" />
              <DropdownMenu.Item
                onSelect={() => setManageOpen(true)}
                className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/10 outline-none"
              >
                <Plus className="h-3.5 w-3.5" />
                {copy.manageCustomEngines} ({allEngines.length - BUILT_IN_SEARCH_ENGINES.length})
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>

        {/* Query Input */}
        <div className="relative flex min-w-0 flex-1 items-center">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                if (query) {
                  setQuery('');
                } else {
                  inputRef.current?.blur();
                }
              }
            }}
            placeholder={copy.searchPlaceholder(activeEngine.name)}
            aria-label={copy.searchPlaceholder(activeEngine.name)}
            autoComplete="off"
            spellCheck={false}
            className="h-10 w-full bg-transparent px-2 text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          {!query && !focused && (
            <kbd
              title="Press / to focus search"
              className="hidden sm:inline-flex h-6 min-w-[24px] items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-secondary)]/80 px-1.5 font-mono text-[11px] text-[var(--text-muted)]"
            >
              /
            </kbd>
          )}
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label={copy.clearSearch}
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          aria-label={`Search with ${activeEngine.name}`}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-hover)] cursor-pointer transition-colors"
        >
          {query.trim() ? <ArrowRight className="h-4 w-4" /> : <Search className="h-4 w-4" />}
        </button>
      </form>

      <CustomEnginesModal open={manageOpen} onOpenChange={setManageOpen} />
    </div>
  );
};
