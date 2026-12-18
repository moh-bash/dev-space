import React, { useEffect, useState } from 'react';
import { BookmarkPlus, Search } from 'lucide-react';
import { fetchPypiPackage, fetchPypiPackagesBatch, type PypiPackageInfo } from '@/src/integrations/pypi';
import { savedPkgRepo } from '@/src/database/repositories';
import { useAppStore } from '@/src/stores/appStore';
import { ErrorState, SkeletonRows } from '@/src/components/ui/Primitives';
import type { WidgetProps } from '@/src/types';

interface PypiSettings extends Record<string, unknown> {
  packages?: string[];
}

const DEFAULT_PYPI = ['fastapi', 'pydantic', 'ruff', 'httpx'];

export const PypiExplorerWidget: React.FC<WidgetProps<PypiSettings>> = ({
  settings,
  onUpdateSettings,
  refreshSignal,
}) => {
  const watched = Array.isArray(settings.packages) && settings.packages.length > 0 ? settings.packages : DEFAULT_PYPI;
  const addToast = useAppStore((s) => s.addToast);

  const [items, setItems] = useState<PypiPackageInfo[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async (force = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchPypiPackagesBatch(watched, force);
      setItems(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch PyPI packages');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(refreshSignal > 0);
  }, [watched.join(','), refreshSignal]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = query.trim().toLowerCase();
    if (!clean) return;
    try {
      const res = await fetchPypiPackage(clean);
      const nextList = [clean, ...watched.filter((p) => p !== clean)].slice(0, 6);
      onUpdateSettings({ packages: nextList });
      setItems((prev) => [res.data, ...prev.filter((p) => p.name.toLowerCase() !== clean)]);
      setQuery('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Package not found on PyPI');
    }
  };

  const savePkg = async (pkg: PypiPackageInfo) => {
    await savedPkgRepo.save({
      ecosystem: 'pypi',
      name: pkg.name,
      version: pkg.version,
      description: pkg.summary ?? '',
      homepageUrl: pkg.project_url ?? `https://pypi.org/project/${pkg.name}/`,
    });
    addToast({ title: 'Saved PyPI package', description: pkg.name, variant: 'success' });
  };

  return (
    <div className="flex h-full flex-col gap-2">
      <form onSubmit={handleLookup} className="flex gap-1.5">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2 top-2 h-3 w-3 text-[var(--text-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Lookup PyPI package..."
            className="h-7 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] pl-7 pr-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="h-7 rounded-[var(--radius-control)] bg-[var(--accent-primary)] px-2.5 text-xs font-medium text-white cursor-pointer"
        >
          Lookup
        </button>
      </form>

      {loading && items.length === 0 ? (
        <SkeletonRows rows={3} />
      ) : error && items.length === 0 ? (
        <ErrorState message={error} onRetry={() => void load(true)} />
      ) : (
        <div className="divide-y divide-[var(--border-subtle)] overflow-y-auto">
          {items.map((pkg) => (
            <div key={pkg.name} className="flex items-center justify-between gap-2 py-2 first:pt-0">
              <a
                href={`https://pypi.org/project/${encodeURIComponent(pkg.name)}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-w-0 flex-1"
              >
                <div className="flex items-center gap-2">
                  <span className="truncate text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent-primary)]">
                    {pkg.name}
                  </span>
                  <span className="font-mono text-[11px] text-[var(--accent-cyan)] tabular-nums">
                    {pkg.version}
                  </span>
                </div>
                {pkg.summary && (
                  <p className="truncate text-[11px] text-[var(--text-muted)]">{pkg.summary}</p>
                )}
              </a>
              <button
                type="button"
                onClick={() => void savePkg(pkg)}
                aria-label={`Save ${pkg.name}`}
                className="shrink-0 rounded p-1 text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
