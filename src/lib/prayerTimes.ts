import type { AppLanguage } from '@/src/types';

export type PrayerKey = 'Fajr' | 'Sunrise' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';
export type ObligatoryPrayerKey = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';

export const OBLIGATORY_PRAYERS: ObligatoryPrayerKey[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
export const DISPLAY_PRAYERS: PrayerKey[] = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

export const PRAYER_LABELS: Record<PrayerKey, { en: string; ar: string }> = {
  Fajr: { en: 'Fajr', ar: 'الفجر' },
  Sunrise: { en: 'Sunrise', ar: 'الشروق' },
  Dhuhr: { en: 'Dhuhr', ar: 'الظهر' },
  Asr: { en: 'Asr', ar: 'العصر' },
  Maghrib: { en: 'Maghrib', ar: 'المغرب' },
  Isha: { en: 'Isha', ar: 'العشاء' },
};

export interface CalculationMethodOption {
  id: number;
  nameEn: string;
  nameAr: string;
}

export const PRAYER_METHODS: CalculationMethodOption[] = [
  { id: 4, nameEn: 'Umm al-Qura University, Makkah', nameAr: 'أم القرى — مكة المكرمة' },
  { id: 3, nameEn: 'Muslim World League (MWL)', nameAr: 'رابطة العالم الإسلامي' },
  { id: 5, nameEn: 'Egyptian General Authority', nameAr: 'الهيئة المصرية العامة للمساحة' },
  { id: 13, nameEn: 'Diyanet İşleri, Turkey', nameAr: 'رئاسة الشؤون الدينية — تركيا' },
  { id: 2, nameEn: 'ISNA (North America)', nameAr: 'ISNA — أمريكا الشمالية' },
  { id: 1, nameEn: 'Univ. of Islamic Sciences, Karachi', nameAr: 'جامعة العلوم الإسلامية — كراتشي' },
  { id: 8, nameEn: 'Gulf Region', nameAr: 'منطقة الخليج' },
  { id: 9, nameEn: 'Kuwait', nameAr: 'الكويت' },
  { id: 10, nameEn: 'Qatar', nameAr: 'قطر' },
  { id: 16, nameEn: 'Dubai (IACAD)', nameAr: 'دبي' },
  { id: 23, nameEn: 'Jordan', nameAr: 'الأردن' },
  { id: 21, nameEn: 'Morocco', nameAr: 'المغرب' },
  { id: 19, nameEn: 'Algeria', nameAr: 'الجزائر' },
  { id: 18, nameEn: 'Tunisia', nameAr: 'تونس' },
  { id: 12, nameEn: 'UOIF (France)', nameAr: 'فرنسا (UOIF)' },
];

export interface CountryPreset {
  country: string;
  nameAr: string;
  defaultMethod: number;
  cities: Array<{ name: string; nameAr: string }>;
}

export const POPULAR_COUNTRIES: CountryPreset[] = [
  {
    country: 'Saudi Arabia',
    nameAr: 'السعودية',
    defaultMethod: 4,
    cities: [
      { name: 'Makkah', nameAr: 'مكة المكرمة' },
      { name: 'Madinah', nameAr: 'المدينة المنورة' },
      { name: 'Riyadh', nameAr: 'الرياض' },
      { name: 'Jeddah', nameAr: 'جدة' },
      { name: 'Dammam', nameAr: 'الدمام' },
    ],
  },
  {
    country: 'Egypt',
    nameAr: 'مصر',
    defaultMethod: 5,
    cities: [
      { name: 'Cairo', nameAr: 'القاهرة' },
      { name: 'Alexandria', nameAr: 'الإسكندرية' },
      { name: 'Giza', nameAr: 'الجيزة' },
    ],
  },
  {
    country: 'United Arab Emirates',
    nameAr: 'الإمارات',
    defaultMethod: 16,
    cities: [
      { name: 'Dubai', nameAr: 'دبي' },
      { name: 'Abu Dhabi', nameAr: 'أبوظبي' },
      { name: 'Sharjah', nameAr: 'الشارقة' },
    ],
  },
  {
    country: 'Jordan',
    nameAr: 'الأردن',
    defaultMethod: 23,
    cities: [
      { name: 'Amman', nameAr: 'عمّان' },
      { name: 'Irbid', nameAr: 'إربد' },
    ],
  },
  {
    country: 'Palestine',
    nameAr: 'فلسطين',
    defaultMethod: 3,
    cities: [
      { name: 'Jerusalem', nameAr: 'القدس' },
      { name: 'Gaza', nameAr: 'غزة' },
      { name: 'Ramallah', nameAr: 'رام الله' },
    ],
  },
  {
    country: 'Syria',
    nameAr: 'سوريا',
    defaultMethod: 5,
    cities: [
      { name: 'Damascus', nameAr: 'دمشق' },
      { name: 'Aleppo', nameAr: 'حلب' },
      { name: 'Homs', nameAr: 'حمص' },
    ],
  },
  {
    country: 'Turkey',
    nameAr: 'تركيا',
    defaultMethod: 13,
    cities: [
      { name: 'Istanbul', nameAr: 'إسطنبول' },
      { name: 'Ankara', nameAr: 'أنقرة' },
      { name: 'Gaziantep', nameAr: 'غازي عنتاب' },
    ],
  },
  {
    country: 'Kuwait',
    nameAr: 'الكويت',
    defaultMethod: 9,
    cities: [{ name: 'Kuwait City', nameAr: 'مدينة الكويت' }],
  },
  {
    country: 'Qatar',
    nameAr: 'قطر',
    defaultMethod: 10,
    cities: [{ name: 'Doha', nameAr: 'الدوحة' }],
  },
  {
    country: 'Iraq',
    nameAr: 'العراق',
    defaultMethod: 3,
    cities: [
      { name: 'Baghdad', nameAr: 'بغداد' },
      { name: 'Basra', nameAr: 'البصرة' },
      { name: 'Erbil', nameAr: 'أربيل' },
    ],
  },
  {
    country: 'Morocco',
    nameAr: 'المغرب',
    defaultMethod: 21,
    cities: [
      { name: 'Rabat', nameAr: 'الرباط' },
      { name: 'Casablanca', nameAr: 'الدار البيضاء' },
      { name: 'Marrakesh', nameAr: 'مراكش' },
    ],
  },
  {
    country: 'Algeria',
    nameAr: 'الجزائر',
    defaultMethod: 19,
    cities: [
      { name: 'Algiers', nameAr: 'الجزائر' },
      { name: 'Oran', nameAr: 'وهران' },
    ],
  },
  {
    country: 'United Kingdom',
    nameAr: 'المملكة المتحدة',
    defaultMethod: 3,
    cities: [
      { name: 'London', nameAr: 'لندن' },
      { name: 'Manchester', nameAr: 'مانشستر' },
      { name: 'Birmingham', nameAr: 'برمنغهام' },
    ],
  },
  {
    country: 'Germany',
    nameAr: 'ألمانيا',
    defaultMethod: 3,
    cities: [
      { name: 'Berlin', nameAr: 'برلين' },
      { name: 'Munich', nameAr: 'ميونخ' },
      { name: 'Hamburg', nameAr: 'هامبورغ' },
    ],
  },
  {
    country: 'France',
    nameAr: 'فرنسا',
    defaultMethod: 12,
    cities: [
      { name: 'Paris', nameAr: 'باريس' },
      { name: 'Lyon', nameAr: 'ليون' },
    ],
  },
  {
    country: 'United States',
    nameAr: 'الولايات المتحدة',
    defaultMethod: 2,
    cities: [
      { name: 'New York', nameAr: 'نيويورك' },
      { name: 'Dearborn', nameAr: 'ديربورن' },
      { name: 'Chicago', nameAr: 'شيكاغو' },
      { name: 'San Francisco', nameAr: 'سان فرانسيسكو' },
    ],
  },
];

export interface PrayerTimesData {
  dateKey: string;
  timings: Record<PrayerKey, string>; // "HH:mm" 24h
  hijriDateEn: string;
  hijriDateAr: string;
  timezone: string;
  methodName: string;
  locationLabel: string;
  fetchedAt: number;
}

const CACHE_PREFIX = 'devspace.prayerCache.v1:';

function cleanTimeString(raw: string): string {
  // Aladhan returns strings like "05:12 (AST)" or "18:03"
  const match = raw.match(/(\d{1,2}):(\d{2})/);
  if (!match) return '00:00';
  return `${match[1].padStart(2, '0')}:${match[2]}`;
}

export function getTodayDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildPrayerCacheKey(opts: {
  dateKey: string;
  mode: 'manual' | 'auto';
  city: string;
  country: string;
  lat?: number;
  lon?: number;
  method: number;
  school: 0 | 1;
}): string {
  const loc =
    opts.mode === 'auto' && typeof opts.lat === 'number' && typeof opts.lon === 'number'
      ? `geo:${opts.lat.toFixed(2)},${opts.lon.toFixed(2)}`
      : `city:${opts.city.trim().toLowerCase()},${opts.country.trim().toLowerCase()}`;
  return `${CACHE_PREFIX}${opts.dateKey}:${loc}:m${opts.method}:s${opts.school}`;
}

export function getCachedPrayerTimes(cacheKey: string): PrayerTimesData | null {
  try {
    const raw = localStorage.getItem(cacheKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PrayerTimesData;
    if (!parsed?.timings?.Fajr || !parsed?.timings?.Isha) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveCachedPrayerTimes(cacheKey: string, data: PrayerTimesData): void {
  try {
    // Keep only recent keys to avoid bloating localStorage
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(CACHE_PREFIX) && !k.includes(data.dateKey)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
    localStorage.setItem(cacheKey, JSON.stringify(data));
  } catch {
    // Ignore storage quota issues
  }
}

interface AladhanResponse {
  code?: number;
  data?: {
    timings?: Record<string, string>;
    date?: {
      hijri?: {
        day?: string;
        year?: string;
        month?: { en?: string; ar?: string };
      };
    };
    meta?: {
      timezone?: string;
      method?: { name?: string };
    };
  };
}

export async function fetchPrayerTimes(opts: {
  mode: 'manual' | 'auto';
  city: string;
  country: string;
  lat?: number;
  lon?: number;
  method: number;
  school: 0 | 1;
  forceRefresh?: boolean;
}): Promise<PrayerTimesData> {
  const dateKey = getTodayDateKey();
  const cacheKey = buildPrayerCacheKey({ ...opts, dateKey });

  if (!opts.forceRefresh) {
    const cached = getCachedPrayerTimes(cacheKey);
    if (cached) return cached;
  }

  const useCoords =
    opts.mode === 'auto' && typeof opts.lat === 'number' && typeof opts.lon === 'number';
  const ddMmYyyy = `${String(new Date().getDate()).padStart(2, '0')}-${String(
    new Date().getMonth() + 1,
  ).padStart(2, '0')}-${new Date().getFullYear()}`;

  const url = useCoords
    ? `https://api.aladhan.com/v1/timings/${ddMmYyyy}?latitude=${encodeURIComponent(
        String(opts.lat),
      )}&longitude=${encodeURIComponent(String(opts.lon))}&method=${opts.method}&school=${opts.school}`
    : `https://api.aladhan.com/v1/timingsByCity/${ddMmYyyy}?city=${encodeURIComponent(
        opts.city.trim() || 'Makkah',
      )}&country=${encodeURIComponent(
        opts.country.trim() || 'Saudi Arabia',
      )}&method=${opts.method}&school=${opts.school}`;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`Aladhan API returned ${res.status}`);
    }
    const json = (await res.json()) as AladhanResponse;
    const t = json.data?.timings;
    if (!t || !t.Fajr || !t.Dhuhr || !t.Asr || !t.Maghrib || !t.Isha) {
      throw new Error('Incomplete prayer times response.');
    }
    const hijri = json.data?.date?.hijri;
    const hijriDateEn = hijri
      ? `${hijri.day ?? ''} ${hijri.month?.en ?? ''} ${hijri.year ?? ''} AH`.trim()
      : '';
    const hijriDateAr = hijri
      ? `${hijri.day ?? ''} ${hijri.month?.ar ?? ''} ${hijri.year ?? ''} هـ`.trim()
      : '';

    const data: PrayerTimesData = {
      dateKey,
      timings: {
        Fajr: cleanTimeString(t.Fajr),
        Sunrise: cleanTimeString(t.Sunrise ?? '06:00'),
        Dhuhr: cleanTimeString(t.Dhuhr),
        Asr: cleanTimeString(t.Asr),
        Maghrib: cleanTimeString(t.Maghrib),
        Isha: cleanTimeString(t.Isha),
      },
      hijriDateEn,
      hijriDateAr,
      timezone: json.data?.meta?.timezone ?? '',
      methodName: json.data?.meta?.method?.name ?? 'AlAdhan',
      locationLabel: opts.city && opts.country ? `${opts.city}, ${opts.country}` : opts.city || opts.country,
      fetchedAt: Date.now(),
    };

    saveCachedPrayerTimes(cacheKey, data);
    return data;
  } finally {
    window.clearTimeout(timer);
  }
}

export interface DetectedLocation {
  lat: number;
  lon: number;
  city: string;
  country: string;
}

export async function detectUserLocation(): Promise<DetectedLocation> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new Error('Geolocation is not supported by this browser.');
  }
  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,
      timeout: 10_000,
      maximumAge: 600_000,
    });
  });

  const lat = Number(position.coords.latitude.toFixed(4));
  const lon = Number(position.coords.longitude.toFixed(4));
  let city = '';
  let country = '';

  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`,
    );
    if (res.ok) {
      const geo = (await res.json()) as {
        city?: string;
        locality?: string;
        principalSubdivision?: string;
        countryName?: string;
      };
      city = geo.city || geo.locality || geo.principalSubdivision || '';
      country = geo.countryName || '';
    }
  } catch {
    // Coordinates remain valid even if reverse-geocoding fails offline
  }

  return { lat, lon, city, country };
}

export interface NextPrayerInfo {
  key: ObligatoryPrayerKey;
  timeStr: string;
  targetDate: Date;
  remainingMs: number;
  remainingFormatted: string;
  isTomorrow: boolean;
}

export function parseTimeToday(hhMm: string, baseDate = new Date()): Date {
  const [hStr, mStr] = hhMm.split(':');
  const d = new Date(baseDate);
  d.setHours(Number(hStr) || 0, Number(mStr) || 0, 0, 0);
  return d;
}

export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function computeNextPrayer(
  timings: Record<PrayerKey, string>,
  now = new Date(),
): NextPrayerInfo {
  for (const key of OBLIGATORY_PRAYERS) {
    const target = parseTimeToday(timings[key], now);
    if (target.getTime() > now.getTime()) {
      const remainingMs = target.getTime() - now.getTime();
      return {
        key,
        timeStr: timings[key],
        targetDate: target,
        remainingMs,
        remainingFormatted: formatCountdown(remainingMs),
        isTomorrow: false,
      };
    }
  }

  // All prayers today have passed — next is Fajr tomorrow
  const tomorrowFajr = parseTimeToday(timings.Fajr, now);
  tomorrowFajr.setDate(tomorrowFajr.getDate() + 1);
  const remainingMs = tomorrowFajr.getTime() - now.getTime();
  return {
    key: 'Fajr',
    timeStr: timings.Fajr,
    targetDate: tomorrowFajr,
    remainingMs,
    remainingFormatted: formatCountdown(remainingMs),
    isTomorrow: true,
  };
}

export function formatPrayerTime(
  hhMm: string,
  use24h: boolean,
  lang: AppLanguage,
): string {
  const [hStr, mStr] = hhMm.split(':');
  const h = Number(hStr) || 0;
  const m = Number(mStr) || 0;
  const mm = String(m).padStart(2, '0');
  if (use24h) {
    return `${String(h).padStart(2, '0')}:${mm}`;
  }
  const h12 = h % 12 || 12;
  const mer = lang === 'ar' ? (h < 12 ? 'ص' : 'م') : h < 12 ? 'AM' : 'PM';
  return `${h12}:${mm} ${mer}`;
}
