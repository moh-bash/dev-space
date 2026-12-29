import type { AppLanguage, ShortcutCategory } from '@/src/types';

export interface CuratedWallpaper {
  id: string;
  titleEn: string;
  titleAr: string;
  category: 'Nature' | 'Space' | 'Architecture' | 'Minimal' | 'Workspace';
  url: string;
  thumbUrl: string;
  credit: string;
  source: 'Unsplash';
}

export const CURATED_WALLPAPERS: CuratedWallpaper[] = [
  {
    id: 'wp_mountain_dawn',
    titleEn: 'Alpine Twilight',
    titleAr: 'شفق الجبال',
    category: 'Nature',
    url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1920&q=85',
    thumbUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=480&q=70',
    credit: 'Bailey Zindel',
    source: 'Unsplash',
  },
  {
    id: 'wp_northern_lights',
    titleEn: 'Aurora Night',
    titleAr: 'الشفق القطبي',
    category: 'Space',
    url: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=1920&q=85',
    thumbUrl: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=480&q=70',
    credit: 'Johny Goerend',
    source: 'Unsplash',
  },
  {
    id: 'wp_deep_nebula',
    titleEn: 'Deep Galaxy',
    titleAr: 'أعماق المجرة',
    category: 'Space',
    url: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1920&q=85',
    thumbUrl: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=480&q=70',
    credit: 'NASA',
    source: 'Unsplash',
  },
  {
    id: 'wp_misty_forest',
    titleEn: 'Misty Pines',
    titleAr: 'غابة الضباب',
    category: 'Nature',
    url: 'https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=1920&q=85',
    thumbUrl: 'https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=480&q=70',
    credit: 'Sergei Akulich',
    source: 'Unsplash',
  },
  {
    id: 'wp_desert_dunes',
    titleEn: 'Quiet Dunes',
    titleAr: 'كثبان الصحراء',
    category: 'Minimal',
    url: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=1920&q=85',
    thumbUrl: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=480&q=70',
    credit: 'Mark Boss',
    source: 'Unsplash',
  },
  {
    id: 'wp_ocean_horizon',
    titleEn: 'Calm Ocean',
    titleAr: 'أفق المحيط',
    category: 'Minimal',
    url: 'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&w=1920&q=85',
    thumbUrl: 'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&w=480&q=70',
    credit: 'Sean Oulashin',
    source: 'Unsplash',
  },
  {
    id: 'wp_modern_arch',
    titleEn: 'Glass Geometry',
    titleAr: 'هندسة معمارية',
    category: 'Architecture',
    url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1920&q=85',
    thumbUrl: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=480&q=70',
    credit: 'Sean Pollock',
    source: 'Unsplash',
  },
  {
    id: 'wp_tokyo_night',
    titleEn: 'Midnight City',
    titleAr: 'مدينة الليل',
    category: 'Architecture',
    url: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=1920&q=85',
    thumbUrl: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=480&q=70',
    credit: 'Aleksandar Pasaric',
    source: 'Unsplash',
  },
  {
    id: 'wp_dark_desk',
    titleEn: 'Focus Desk',
    titleAr: 'مكتب البرمجة',
    category: 'Workspace',
    url: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1920&q=85',
    thumbUrl: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=480&q=70',
    credit: 'Christopher Gower',
    source: 'Unsplash',
  },
  {
    id: 'wp_abstract_wave',
    titleEn: 'Midnight Waves',
    titleAr: 'أمواج داكنة',
    category: 'Minimal',
    url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1920&q=85',
    thumbUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=480&q=70',
    credit: 'Milad Fakurian',
    source: 'Unsplash',
  },
  {
    id: 'wp_snow_peaks',
    titleEn: 'Nordic Peaks',
    titleAr: 'قمم الشمال',
    category: 'Nature',
    url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1920&q=85',
    thumbUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=480&q=70',
    credit: 'Kalen Emsley',
    source: 'Unsplash',
  },
  {
    id: 'wp_minimal_setup',
    titleEn: 'Clean Studio',
    titleAr: 'استوديو بسيط',
    category: 'Workspace',
    url: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1920&q=85',
    thumbUrl: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=480&q=70',
    credit: 'Clément Hélardot',
    source: 'Unsplash',
  },
];

export const FREE_WALLPAPER_SITES = [
  { name: 'Unsplash', url: 'https://unsplash.com/t/wallpapers', descEn: 'Free high-resolution photography', descAr: 'صور مجانية عالية الدقة' },
  { name: 'Pexels', url: 'https://www.pexels.com/search/desktop%20wallpaper/', descEn: 'Free stock desktop wallpapers', descAr: 'خلفيات مجانية لسطح المكتب' },
  { name: 'Wallhaven', url: 'https://wallhaven.cc/toplist', descEn: 'Curated HD & 4K wallpapers', descAr: 'خلفيات HD و4K مختارة' },
];

export const MAX_LOCAL_WALLPAPER_BYTES = 8 * 1024 * 1024; // 8 MB

export function validateWallpaperUrl(raw: string): { valid: boolean; reason?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, reason: 'Please enter an image URL.' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return { valid: false, reason: 'Wallpaper URL must use HTTPS (https://).' };
    }
    if (parsed.username || parsed.password) {
      return { valid: false, reason: 'Credentials are not allowed in wallpaper URLs.' };
    }
    return { valid: true };
  } catch {
    return { valid: false, reason: 'Please enter a valid HTTPS image URL.' };
  }
}

export function getDailyWallpaper(dateKey = new Date().toISOString().slice(0, 10)): CuratedWallpaper {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return CURATED_WALLPAPERS[hash % CURATED_WALLPAPERS.length];
}

export function getRandomWallpaper(excludeUrl?: string): CuratedWallpaper {
  const pool = CURATED_WALLPAPERS.filter((w) => w.url !== excludeUrl);
  const target = pool.length > 0 ? pool : CURATED_WALLPAPERS;
  return target[Math.floor(Math.random() * target.length)];
}

export function getWallpaperTitle(wp: CuratedWallpaper, lang: AppLanguage): string {
  return lang === 'ar' ? wp.titleAr : wp.titleEn;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export function validateWallpaperFile(file: File): { valid: boolean; reason?: string } {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];
  if (!allowed.includes(file.type)) {
    return { valid: false, reason: 'Supported formats: JPG, PNG, WebP, AVIF, GIF.' };
  }
  if (file.size > MAX_LOCAL_WALLPAPER_BYTES) {
    return { valid: false, reason: 'Image must be 8 MB or smaller.' };
  }
  return { valid: true };
}

export function translateShortcutCategory(cat: ShortcutCategory | 'All' | 'Favorites', lang: AppLanguage): string {
  if (lang === 'en') return cat;
  const map: Record<ShortcutCategory | 'All' | 'Favorites', string> = {
    All: 'الكل',
    Favorites: 'المفضلة',
    Code: 'البرمجة',
    Docs: 'التوثيق',
    Cloud: 'السحابة',
    Design: 'التصميم',
    Community: 'المجتمع',
    AI: 'الذكاء',
    General: 'عام',
  };
  return map[cat] ?? cat;
}

/**
 * Fetches an HTTPS wallpaper image and converts it to a data URL so it can be
 * cached locally in IndexedDB for instant offline startup. Returns null when
 * blocked by CORS, offline, or exceeding MAX_LOCAL_WALLPAPER_BYTES.
 */
export async function downloadWallpaperAsDataUrl(
  rawUrl: string,
): Promise<{ dataUrl: string; mimeType: string; sizeBytes: number } | null> {
  const check = validateWallpaperUrl(rawUrl);
  if (!check.valid) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    const res = await fetch(rawUrl.trim(), { signal: controller.signal, mode: 'cors' });
    clearTimeout(timer);
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob.type.startsWith('image/')) return null;
    if (blob.size <= 0 || blob.size > MAX_LOCAL_WALLPAPER_BYTES) return null;
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () =>
        typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Invalid data URL'));
      reader.onerror = () => reject(new Error('FileReader failed'));
      reader.readAsDataURL(blob);
    });
    if (!dataUrl.startsWith('data:image/')) return null;
    return { dataUrl, mimeType: blob.type, sizeBytes: blob.size };
  } catch {
    return null;
  }
}

