import React, { useMemo, useState } from 'react';
import { useAppStore } from '@/src/stores/appStore';

export const WallpaperBackdrop: React.FC = () => {
  const wallpaperMode = useAppStore((s) => s.preferences.wallpaperMode ?? 'preset');
  const wallpaperUrl = useAppStore((s) => s.preferences.wallpaperUrl ?? '');
  const wallpaperId = useAppStore((s) => s.preferences.wallpaperId ?? '');
  const wallpaperBlur = useAppStore((s) => s.preferences.wallpaperBlur ?? 0);
  const wallpaperDim = useAppStore((s) => s.preferences.wallpaperDim ?? 42);
  const theme = useAppStore((s) => s.preferences.theme);
  const localWallpapers = useAppStore((s) => s.localWallpapers);

  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const activeSrc = useMemo(() => {
    if (wallpaperMode === 'local' && wallpaperId) {
      return localWallpapers.find((w) => w.id === wallpaperId)?.dataUrl ?? null;
    }
    if (wallpaperMode === 'remote' && wallpaperUrl) {
      return wallpaperUrl;
    }
    return null;
  }, [wallpaperMode, wallpaperId, wallpaperUrl, localWallpapers]);

  const showImage = Boolean(activeSrc && activeSrc !== failedSrc);
  const isLight = theme === 'light';
  const dimAlpha = Math.max(0, Math.min(0.85, wallpaperDim / 100));

  return (
    <div className="ds-backdrop" aria-hidden="true">
      {showImage && activeSrc && (
        <>
          <img
            src={activeSrc}
            alt=""
            className="ds-wallpaper-img"
            style={{
              filter: wallpaperBlur > 0 ? `blur(${wallpaperBlur}px)` : undefined,
            }}
            onError={() => setFailedSrc(activeSrc)}
            onLoad={() => {
              if (failedSrc === activeSrc) setFailedSrc(null);
            }}
          />
          <div
            className="ds-wallpaper-scrim"
            style={{
              backgroundColor: isLight
                ? `rgba(248, 250, 252, ${Math.min(0.75, dimAlpha * 0.85)})`
                : `rgba(5, 8, 16, ${dimAlpha})`,
              backgroundImage: isLight
                ? 'radial-gradient(65% 55% at 50% 35%, rgba(255,255,255,0.1), rgba(15,23,42,0.18))'
                : 'radial-gradient(65% 55% at 50% 35%, rgba(0,0,0,0.08), rgba(0,0,0,0.45))',
            }}
          />
        </>
      )}
    </div>
  );
};
