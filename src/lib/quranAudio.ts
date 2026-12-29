import { z } from 'zod';
import { fetchWithCache } from '@/src/integrations/client';
import type { QuranPlayMode } from '@/src/types';

export interface QuranReciter {
  id: string;
  nameAr: string;
  nameEn: string;
  /** Verified HTTP-200 direct full-surah MP3 base URL from mp3quran.net (padded 001.mp3..114.mp3) */
  surahBaseUrl: string;
  /** Verified HTTP-200 ayah audio bitrate on cdn.islamic.network (used for Page & Juz playback) */
  ayahBitrate: 64 | 128;
}

export const QURAN_RECITERS: QuranReciter[] = [
  {
    id: 'ar.alafasy',
    nameAr: 'مشاري راشد العفاسي',
    nameEn: 'Mishary Rashid Alafasy',
    surahBaseUrl: 'https://server8.mp3quran.net/afs',
    ayahBitrate: 128,
  },
  {
    id: 'ar.husary',
    nameAr: 'محمود خليل الحصري',
    nameEn: 'Mahmoud Khalil Al-Husary',
    surahBaseUrl: 'https://server13.mp3quran.net/husr',
    ayahBitrate: 128,
  },
  {
    id: 'ar.minshawi',
    nameAr: 'محمد صديق المنشاوي',
    nameEn: 'Mohamed Siddiq El-Minshawi',
    surahBaseUrl: 'https://server10.mp3quran.net/minsh',
    ayahBitrate: 128,
  },
  {
    id: 'ar.abdulbasitmurattal',
    nameAr: 'عبد الباسط عبد الصمد (مرتل)',
    nameEn: 'Abdul Basit (Murattal)',
    surahBaseUrl: 'https://server7.mp3quran.net/basit',
    ayahBitrate: 64,
  },
  {
    id: 'ar.abdurrahmaansudais',
    nameAr: 'عبد الرحمن السديس',
    nameEn: 'Abdurrahman As-Sudais',
    surahBaseUrl: 'https://server11.mp3quran.net/sds',
    ayahBitrate: 64,
  },
  {
    id: 'ar.mahermuaiqly',
    nameAr: 'ماهر المعيقلي',
    nameEn: 'Maher Al Muaiqly',
    surahBaseUrl: 'https://server12.mp3quran.net/maher',
    ayahBitrate: 128,
  },
  {
    id: 'ar.saoodshuraym',
    nameAr: 'سعود الشريم',
    nameEn: 'Saud Al-Shuraim',
    surahBaseUrl: 'https://server7.mp3quran.net/shur',
    ayahBitrate: 64,
  },
  {
    id: 'ar.shaatree',
    nameAr: 'أبو بكر الشاطري',
    nameEn: 'Abu Bakr Al-Shatri',
    surahBaseUrl: 'https://server11.mp3quran.net/shatri',
    ayahBitrate: 128,
  },
  {
    id: 'ar.ahmedajamy',
    nameAr: 'أحمد العجمي',
    nameEn: 'Ahmed Al-Ajmy',
    surahBaseUrl: 'https://server10.mp3quran.net/ajm',
    ayahBitrate: 128,
  },
  {
    id: 'ar.hudhaify',
    nameAr: 'علي الحذيفي',
    nameEn: 'Ali Al-Hudhaify',
    surahBaseUrl: 'https://server9.mp3quran.net/hthfi',
    ayahBitrate: 128,
  },
  {
    id: 'ar.muhammadayyoub',
    nameAr: 'محمد أيوب',
    nameEn: 'Muhammad Ayyub',
    surahBaseUrl: 'https://server8.mp3quran.net/ayyub',
    ayahBitrate: 128,
  },
  {
    id: 'ar.hanirifai',
    nameAr: 'هاني الرفاعي',
    nameEn: 'Hani Ar-Rifai',
    surahBaseUrl: 'https://server8.mp3quran.net/hani',
    ayahBitrate: 64,
  },
];

export const QURAN_MODE_LIMITS: Record<QuranPlayMode, number> = {
  surah: 114,
  page: 604,
  juz: 30,
};

export function clampQuranNumber(mode: QuranPlayMode, value: number): number {
  const max = QURAN_MODE_LIMITS[mode];
  if (!Number.isFinite(value)) return 1;
  return Math.max(1, Math.min(max, Math.round(value)));
}

export function getReciterById(reciterId?: string): QuranReciter {
  return QURAN_RECITERS.find((r) => r.id === reciterId) ?? QURAN_RECITERS[0];
}

export function buildSurahAudioUrl(reciterId: string, surahNumber: number): string {
  const reciter = getReciterById(reciterId);
  const clamped = clampQuranNumber('surah', surahNumber);
  const padded = String(clamped).padStart(3, '0');
  return `${reciter.surahBaseUrl}/${padded}.mp3`;
}

export function buildAyahAudioUrl(reciterId: string, globalAyahNumber: number): string {
  const reciter = getReciterById(reciterId);
  return `https://cdn.islamic.network/quran/audio/${reciter.ayahBitrate}/${reciter.id}/${globalAyahNumber}.mp3`;
}

const SurahMetaSchema = z.object({
  number: z.number(),
  name: z.string(),
  englishName: z.string(),
  englishNameTranslation: z.string().optional().default(''),
  numberOfAyahs: z.number(),
  revelationType: z.string().optional().default(''),
});

export type SurahMeta = z.infer<typeof SurahMetaSchema>;

const SurahListResponseSchema = z.object({
  code: z.number(),
  data: z.array(SurahMetaSchema),
});

const AyahAudioItemSchema = z.object({
  number: z.number(),
  numberInSurah: z.number(),
  text: z.string(),
  audio: z.string().optional().default(''),
  surah: z.object({
    number: z.number(),
    name: z.string(),
    englishName: z.string(),
  }),
  page: z.number().optional(),
  juz: z.number().optional(),
});

export type AyahAudioItem = z.infer<typeof AyahAudioItemSchema>;

const AyahCollectionResponseSchema = z.object({
  code: z.number(),
  data: z.object({
    number: z.number(),
    ayahs: z.array(AyahAudioItemSchema),
  }),
});

const QURAN_META_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const QURAN_COLLECTION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export async function fetchSurahList(): Promise<SurahMeta[]> {
  const res = await fetchWithCache({
    key: 'quran:surahs:v1',
    url: 'https://api.alquran.cloud/v1/surah',
    ttlMs: QURAN_META_TTL_MS,
    schema: SurahListResponseSchema,
  });
  return res.data.data;
}

export async function fetchQuranAyahQueue(
  mode: 'page' | 'juz',
  num: number,
  reciterId: string,
): Promise<AyahAudioItem[]> {
  const reciter = getReciterById(reciterId);
  const clamped = clampQuranNumber(mode, num);
  const url = `https://api.alquran.cloud/v1/${mode}/${clamped}/${reciter.id}`;
  const res = await fetchWithCache({
    key: `quran:${mode}:${clamped}:${reciter.id}`,
    url,
    ttlMs: QURAN_COLLECTION_TTL_MS,
    schema: AyahCollectionResponseSchema,
  });
  return res.data.data.ayahs.map((ayah) => ({
    ...ayah,
    audio: ayah.audio && ayah.audio.startsWith('https://')
      ? ayah.audio
      : buildAyahAudioUrl(reciter.id, ayah.number),
  }));
}

export function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}
