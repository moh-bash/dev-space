import React, { useRef, useState } from 'react';
import {
  Check,
  ExternalLink,
  ImagePlus,
  Link2,
  Shuffle,
  Trash2,
} from 'lucide-react';
import { useAppStore } from '@/src/stores/appStore';
import {
  CURATED_WALLPAPERS,
  FREE_WALLPAPER_SITES,
  getWallpaperTitle,
  readFileAsDataUrl,
  validateWallpaperFile,
  validateWallpaperUrl,
} from '@/src/lib/wallpapers';
import { t } from '@/src/lib/i18n';
import { Button, Input } from '@/src/components/ui/Primitives';
import type { BackgroundPreset } from '@/src/types';

const BG_PRESETS: Array<{ id: BackgroundPreset; labelEn: string; labelAr: string; style: React.CSSProperties }> = [
  {
    id: 'aurora',
    labelEn: 'Aurora',
    labelAr: 'شفق',
    style: {
      background:
        'radial-gradient(circle at 50% 0%, rgba(59,130,246,0.48), transparent 70%), radial-gradient(circle at 85% 30%, rgba(6,182,212,0.32), transparent 60%), #0B101B',
    },
  },
  {
    id: 'horizon',
    labelEn: 'Horizon',
    labelAr: 'أفق',
    style: {
      background: 'linear-gradient(180deg, rgba(59,130,246,0.42) 0%, rgba(15,23,42,0.95) 68%)',
    },
  },
  {
    id: 'grid',
    labelEn: 'Grid',
    labelAr: 'شبكة',
    style: {
      backgroundColor: '#0B101B',
      backgroundImage:
        'linear-gradient(to right, rgba(148,163,184,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.2) 1px, transparent 1px)',
      backgroundSize: '12px 12px',
    },
  },
  {
    id: 'minimal',
    labelEn: 'Minimal',
    labelAr: 'بسيط',
    style: { backgroundColor: '#0B101B' },
  },
];

type PickerTab = 'presets' | 'gallery' | 'local';

export const WallpaperPicker: React.FC = () => {
  const preferences = useAppStore((s) => s.preferences);
  const localWallpapers = useAppStore((s) => s.localWallpapers);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const addLocalWallpaper = useAppStore((s) => s.addLocalWallpaper);
  const deleteLocalWallpaper = useAppStore((s) => s.deleteLocalWallpaper);
  const applyRemoteWallpaper = useAppStore((s) => s.applyRemoteWallpaper);
  const applyLocalWallpaper = useAppStore((s) => s.applyLocalWallpaper);
  const applyPresetBackground = useAppStore((s) => s.applyPresetBackground);
  const shuffleFreeWallpaper = useAppStore((s) => s.shuffleFreeWallpaper);

  const lang = preferences.language ?? 'en';
  const copy = t(lang);

  const initialTab: PickerTab =
    preferences.wallpaperMode === 'local'
      ? 'local'
      : preferences.wallpaperMode === 'remote'
        ? 'gallery'
        : 'presets';

  const [tab, setTab] = useState<PickerTab>(initialTab);
  const [urlInput, setUrlInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isPhotoActive =
    (preferences.wallpaperMode === 'remote' && Boolean(preferences.wallpaperUrl)) ||
    (preferences.wallpaperMode === 'local' && Boolean(preferences.wallpaperId));

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    const validation = validateWallpaperFile(file);
    if (!validation.valid) {
      setError(validation.reason ?? 'Invalid image file.');
      return;
    }

    setUploading(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      await addLocalWallpaper({
        name: file.name,
        mimeType: file.type,
        dataUrl,
        sizeBytes: file.size,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save local image.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleApplyUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const validation = validateWallpaperUrl(urlInput);
    if (!validation.valid) {
      setError(validation.reason ?? 'Invalid HTTPS URL.');
      return;
    }
    await applyRemoteWallpaper(urlInput.trim());
    setUrlInput('');
  };

  return (
    <div className="space-y-3">
      {/* Mode Switch Tabs */}
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-1">
        {(
          [
            { id: 'presets', label: copy.bgTabPresets },
            { id: 'gallery', label: copy.bgTabFreeGallery },
            { id: 'local', label: copy.bgTabLocal },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setError(null);
              }}
              className={`rounded-lg px-2 py-1.5 text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                active
                  ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Presets Tab */}
      {tab === 'presets' && (
        <div className="grid grid-cols-2 gap-2">
          {BG_PRESETS.map((preset) => {
            const active =
              (preferences.wallpaperMode ?? 'preset') === 'preset' &&
              (preferences.backgroundPreset ?? 'aurora') === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => void applyPresetBackground(preset.id)}
                className={`rounded-xl border p-1.5 text-start cursor-pointer transition-colors ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10'
                    : 'border-[var(--border-default)] hover:border-[var(--text-muted)]'
                }`}
              >
                <div
                  className="h-10 w-full rounded-lg border border-white/10"
                  style={preset.style}
                />
                <span className="mt-1.5 block px-0.5 text-[11px] font-medium text-[var(--text-primary)]">
                  {lang === 'ar' ? preset.labelAr : preset.labelEn}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Free Online Gallery Tab */}
      {tab === 'gallery' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-[11px] text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.wallpaperDailyRotate ?? false}
                onChange={(e) =>
                  void updatePreferences({
                    wallpaperDailyRotate: e.target.checked,
                    wallpaperDailySeed: e.target.checked
                      ? new Date().toISOString().slice(0, 10)
                      : '',
                  })
                }
              />
              {copy.dailyWallpaperToggle}
            </label>
            <button
              type="button"
              onClick={() => void shuffleFreeWallpaper()}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-card)] cursor-pointer"
            >
              <Shuffle className="h-3 w-3 text-[var(--accent-primary)]" />
              {lang === 'ar' ? 'عشوائي' : 'Shuffle'}
            </button>
          </div>

          <div className="grid max-h-56 grid-cols-2 gap-2 overflow-y-auto pe-1">
            {CURATED_WALLPAPERS.map((wp) => {
              const isCached = localWallpapers.some((lw) => lw.sourceUrl === wp.url);
              const active =
                (preferences.wallpaperMode === 'remote' && preferences.wallpaperUrl === wp.url) ||
                (preferences.wallpaperMode === 'local' &&
                  localWallpapers.some((lw) => lw.id === preferences.wallpaperId && lw.sourceUrl === wp.url));
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => void applyRemoteWallpaper(wp.url)}
                  className={`group relative overflow-hidden rounded-xl border text-start cursor-pointer transition-all ${
                    active
                      ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]'
                      : 'border-[var(--border-default)] hover:border-[var(--text-muted)]'
                  }`}
                >
                  <img
                    src={wp.thumbUrl}
                    alt={getWallpaperTitle(wp, lang)}
                    loading="lazy"
                    className="h-16 w-full object-cover transition-transform duration-200 group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-2 py-1 flex items-center justify-between gap-1">
                    <p className="truncate text-[10px] font-medium text-white">
                      {getWallpaperTitle(wp, lang)}
                    </p>
                    {isCached && (
                      <span
                        title={copy.wallpaperCachedLocally}
                        className="shrink-0 rounded bg-emerald-500/80 px-1 py-0.5 text-[8px] font-semibold text-white"
                      >
                        {lang === 'ar' ? 'محفوظة' : 'Cached'}
                      </span>
                    )}
                  </div>
                  {active && (
                    <span className="absolute end-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white">
                      <Check className="h-2.5 w-2.5" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <p className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/65 px-2.5 py-1.5 text-[10px] leading-relaxed text-[var(--text-muted)]">
            {copy.wallpaperAutoCacheNote}
          </p>

          {/* Paste custom free wallpaper HTTPS URL */}
          <form onSubmit={handleApplyUrl} className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
              <Link2 className="h-3 w-3" />
              {copy.pasteImageUrl}
            </label>
            <div className="flex gap-1.5">
              <Input
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="h-8 text-xs font-mono"
              />
              <Button type="submit" size="sm" variant="primary" className="h-8 px-3 text-xs">
                {copy.applyUrl}
              </Button>
            </div>
          </form>

          {/* Free Wallpaper Sites */}
          <div className="space-y-1 text-[11px] text-[var(--text-muted)]">
            <p>{copy.freeSourcesHint}</p>
            <div className="flex flex-wrap gap-2">
              {FREE_WALLPAPER_SITES.map((site) => (
                <a
                  key={site.name}
                  href={site.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]"
                >
                  {site.name}
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Local Upload Tab */}
      {tab === 'local' && (
        <div className="space-y-3">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void handleFileChange(e.dataTransfer.files?.[0]);
            }}
            className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--bg-secondary)]/70 px-3 py-5 text-center"
          >
            <ImagePlus className="h-6 w-6 text-[var(--accent-primary)]" />
            <Button
              type="button"
              size="sm"
              variant="primary"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploading ? (lang === 'ar' ? 'جاري الحفظ...' : 'Saving...') : copy.uploadLocalWallpaper}
            </Button>
            <p className="text-[10px] text-[var(--text-muted)]">{copy.uploadLocalHint}</p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
              onChange={(e) => void handleFileChange(e.target.files?.[0])}
              className="hidden"
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-medium text-[var(--text-secondary)]">
              {copy.savedLocalWallpapers} ({localWallpapers.length})
            </p>
            {localWallpapers.length === 0 ? (
              <p className="text-[11px] text-[var(--text-muted)]">{copy.noLocalWallpapers}</p>
            ) : (
              <div className="grid max-h-44 grid-cols-2 gap-2 overflow-y-auto pe-1">
                {localWallpapers.map((wp) => {
                  const active =
                    preferences.wallpaperMode === 'local' &&
                    preferences.wallpaperId === wp.id;
                  return (
                    <div
                      key={wp.id}
                      className={`group relative overflow-hidden rounded-xl border ${
                        active
                          ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]'
                          : 'border-[var(--border-default)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => void applyLocalWallpaper(wp.id)}
                        className="block w-full cursor-pointer text-start"
                      >
                        <img
                          src={wp.dataUrl}
                          alt={wp.name}
                          className="h-16 w-full object-cover"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-2 py-1">
                          <p className="truncate text-[10px] font-medium text-white">{wp.name}</p>
                        </div>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${wp.name}`}
                        onClick={() => void deleteLocalWallpaper(wp.id)}
                        className="absolute end-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/65 text-white opacity-0 transition-opacity hover:bg-[var(--status-error)] group-hover:opacity-100 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-[11px] text-[var(--status-error)]">
          {error}
        </p>
      )}

      {/* Photo Adjustments when remote/local wallpaper active */}
      {isPhotoActive && (
        <div className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 p-2.5">
          <label className="text-[11px]">
            <div className="flex justify-between text-[var(--text-secondary)]">
              <span>{copy.blurLabel}</span>
              <span className="font-mono tabular-nums">{preferences.wallpaperBlur ?? 0}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={20}
              step={1}
              value={preferences.wallpaperBlur ?? 0}
              onChange={(e) => void updatePreferences({ wallpaperBlur: Number(e.target.value) })}
              className="mt-1.5 w-full"
            />
          </label>
          <label className="text-[11px]">
            <div className="flex justify-between text-[var(--text-secondary)]">
              <span>{copy.dimLabel}</span>
              <span className="font-mono tabular-nums">{preferences.wallpaperDim ?? 42}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={80}
              step={2}
              value={preferences.wallpaperDim ?? 42}
              onChange={(e) => void updatePreferences({ wallpaperDim: Number(e.target.value) })}
              className="mt-1.5 w-full"
            />
          </label>
        </div>
      )}
    </div>
  );
};
