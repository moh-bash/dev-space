import React, { useEffect, useState } from 'react';
import { BookmarkPlus, Plus, X } from 'lucide-react';
import { fetchNpmWatchedPackages, type NpmLatestPackage } from '@/src/integrations/npm';
import { savedPkgRepo } from '@/src/database/repositories';
import { useAppStore } from '@/src/stores/appStore';
import { ErrorState, SkeletonRows } from '@/src/components/ui/Primitives';
import type { WidgetProps } from '@/src/types';

interface NpmWatcherSettings extends Record<string, unknown> {
  packages?: string[];
}

const DEFAULT_PKGS = ['react', 'typescript', 'vite', 'zustand'];

export const NpmWatcherWidget: React.FC<WidgetProps<NpmWatcherSettings>> = ({
  settings,
  onUpdateSettings,
  refreshSignal,
}) => {
  const watched = Array.isArray(settings.packages) && settings.packages.length > 0 ? settings.packages : DEFAULT_PKGS;
  const addToast = useAppStore((s) => s.addToast);

  const [packages, setPackages] = useState<NpmLatestPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');

  const load = async (force = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchNpmWatchedPackages(watched, force);
      setPackages(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach npm registry');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(refreshSignal > 0);
  }, [watched.join(','), refreshSignal]);

  const addPackage = (e: React.FormEvent) => {
    e.preventDefault();
    const name = draft.trim().toLowerCase();
    if (!name || watched.includes(name)) return;
    onUpdateSettings({ packages: [...watched, name].slice(0, 8) });
    setDraft('');
  };

  const removePackage = (name: string) => {
    if (watched.length <= 1) return;
    onUpdateSettings({ packages: watched.filter((p) => p !== name) });
  };

  const saveToLibrary = async (pkg: NpmLatestPackage) => {
    await savedPkgRepo.save({
      ecosystem: 'npm',
      name: pkg.name,
      version: pkg.version,
      description: pkg.description ?? '',
      homepageUrl: pkg.homepage ?? `https://www.npmjs.com/package/${pkg.name}`,
    });
    addToast({ title: 'Saved npm package', description: pkg.name, variant: 'success' });
  };

  return (
    <div className="flex h-full flex-col gap-2">
      <form onSubmit={addPackage} className="flex gap-1.5">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Watch package (e.g. zod)"
          className="h-7 min-w-0 flex-1 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
        />
        <button
          type="submit"
          aria-label="Watch npm package"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-[var(--accent-primary)] text-white cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </form>

      {loading && packages.length === 0 ? (
        <SkeletonRows rows={3} />
      ) : error && packages.length === 0 ? (
        <ErrorState message={error} onRetry={() => void load(true)} />
      ) : (
        <div className="divide-y divide-[var(--border-subtle)] overflow-y-auto">
          {packages.map((pkg) => (
            <div key={pkg.name} className="group/pkg flex items-center justify-between gap-2 py-2 first:pt-0">
              <a
                href={`https://www.npmjs.com/package/${encodeURIComponent(pkg.name)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-w-0 flex-1"
              >
                <div className="flex items-center gap-2">
                  <span className="truncate text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent-primary)]">
                    {pkg.name}
                  </span>
                  <span className="font-mono text-[11px] text-[var(--accent-cyan)] tabular-nums">
                    v{pkg.version}
                  </span>
                </div>
                {pkg.description && (
                  <p className="truncate text-[11px] text-[var(--text-muted)]">{pkg.description}</p>
                )}
              </a>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => void saveToLibrary(pkg)}
                  aria-label={`Save ${pkg.name}`}
                  className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer"
                >
                  <BookmarkPlus className="h-3.5 w-3.5" />
                </button>
                {watched.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removePackage(pkg.name)}
                    aria-label={`Unwatch ${pkg.name}`}
                    className="opacity-0 group-hover/pkg:opacity-100 rounded p-1 text-[var(--text-muted)] hover:text-[var(--status-error)] cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
