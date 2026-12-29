import { describe, expect, it } from 'vitest';
import {
  CURATED_WALLPAPERS,
  FREE_WALLPAPER_SITES,
  MAX_LOCAL_WALLPAPER_BYTES,
  getDailyWallpaper,
  getRandomWallpaper,
  getWallpaperTitle,
  translateShortcutCategory,
  validateWallpaperFile,
  validateWallpaperUrl,
} from '@/src/lib/wallpapers';
import {
  DEVSPACE_PUBLIC_URL,
  buildChromeExtensionManifest,
  buildChromeRedirectHtml,
  buildChromeRedirectManifest,
} from '@/src/lib/chromeExtension';

describe('Wallpapers & Chrome Extension Manifest', () => {
  it('validates wallpaper URLs (allows HTTPS, rejects HTTP, credentials, empty, invalid)', () => {
    expect(validateWallpaperUrl('https://images.unsplash.com/photo-123').valid).toBe(true);
    expect(validateWallpaperUrl('http://images.unsplash.com/photo-123').valid).toBe(false);
    expect(validateWallpaperUrl('https://user:pass@example.com/a.jpg').valid).toBe(false);
    expect(validateWallpaperUrl('').valid).toBe(false);
    expect(validateWallpaperUrl('not-a-url').valid).toBe(false);
    expect(validateWallpaperUrl('javascript:alert(1)').valid).toBe(false);
  });

  it('validates local wallpaper image files and size limit', () => {
    const validPng = new File(['abc'], 'bg.png', { type: 'image/png' });
    const validWebp = new File(['abc'], 'bg.webp', { type: 'image/webp' });
    const invalidPdf = new File(['abc'], 'doc.pdf', { type: 'application/pdf' });
    const oversized = new File([new Uint8Array(MAX_LOCAL_WALLPAPER_BYTES + 1)], 'huge.jpg', {
      type: 'image/jpeg',
    });

    expect(validateWallpaperFile(validPng).valid).toBe(true);
    expect(validateWallpaperFile(validWebp).valid).toBe(true);
    expect(validateWallpaperFile(invalidPdf).valid).toBe(false);
    expect(validateWallpaperFile(oversized).valid).toBe(false);
  });

  it('picks deterministic daily wallpapers and excludes current URL when shuffling', () => {
    const dayA1 = getDailyWallpaper('2026-05-01');
    const dayA2 = getDailyWallpaper('2026-05-01');
    expect(dayA1.id).toBe(dayA2.id);

    const first = CURATED_WALLPAPERS[0];
    for (let i = 0; i < 15; i++) {
      expect(getRandomWallpaper(first.url).url).not.toBe(first.url);
    }

    expect(CURATED_WALLPAPERS.length).toBeGreaterThanOrEqual(10);
    expect(FREE_WALLPAPER_SITES.length).toBeGreaterThanOrEqual(3);
  });

  it('translates wallpaper titles and shortcut categories for EN and AR', () => {
    const wp = CURATED_WALLPAPERS[0];
    expect(getWallpaperTitle(wp, 'en')).toBe(wp.titleEn);
    expect(getWallpaperTitle(wp, 'ar')).toBe(wp.titleAr);

    expect(translateShortcutCategory('Code', 'en')).toBe('Code');
    expect(translateShortcutCategory('Code', 'ar')).toBe('البرمجة');
    expect(translateShortcutCategory('Favorites', 'ar')).toBe('المفضلة');
    expect(translateShortcutCategory('All', 'ar')).toBe('الكل');
  });

  it('builds a valid Chrome Manifest V3 configuration for New Tab override', () => {
    const manifest = buildChromeExtensionManifest();
    expect(manifest.manifest_version).toBe(3);
    expect(manifest.chrome_url_overrides.newtab).toBe('index.html');
    expect(manifest.offline_enabled).toBe(true);
    expect(manifest.icons['192']).toBeTruthy();
    expect(manifest.icons['512']).toBeTruthy();
  });

  it('builds MV3-safe no-store redirect extension files targeting dev-space-hazel.vercel.app', () => {
    const redirectManifest = buildChromeRedirectManifest();
    expect(redirectManifest.manifest_version).toBe(3);
    expect(redirectManifest.chrome_url_overrides.newtab).toBe('newtab.html');

    const html = buildChromeRedirectHtml(DEVSPACE_PUBLIC_URL);
    expect(html).toContain('http-equiv="refresh"');
    expect(html).toContain(DEVSPACE_PUBLIC_URL);
    expect(html.toLowerCase()).not.toContain('<script');

    // Rejects unsafe non-https target URLs by falling back safely
    expect(buildChromeRedirectHtml('javascript:alert(1)')).toContain(DEVSPACE_PUBLIC_URL);
  });
});
