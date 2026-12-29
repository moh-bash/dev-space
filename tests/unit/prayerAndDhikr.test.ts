import { describe, expect, it } from 'vitest';
import {
  computeNextPrayer,
  formatCountdown,
  formatPrayerTime,
  type PrayerKey,
} from '@/src/lib/prayerTimes';
import {
  ADHAN_VOICES,
  MAX_CUSTOM_AUDIO_BYTES,
  getAdhanVoiceLabel,
  getBuiltinAudioCacheId,
  validateAudioFile,
} from '@/src/lib/adhanAudio';
import { STARTUP_AYAHS } from '@/src/lib/startupSound';
import {
  DHIKR_COLLECTION,
  filterDhikrByMode,
  getDailyDhikr,
  getDhikrDisplayText,
  getNextDhikr,
} from '@/src/lib/dhikr';

const SAMPLE_TIMINGS: Record<PrayerKey, string> = {
  Fajr: '05:00',
  Sunrise: '06:20',
  Dhuhr: '12:15',
  Asr: '15:35',
  Maghrib: '18:05',
  Isha: '19:35',
};

describe('Prayer Times, Adhan Audio & Dhikr', () => {
  it('computes the next prayer accurately throughout the day and after Isha', () => {
    const midDay = new Date(2026, 4, 1, 13, 0, 0);
    const nextAsr = computeNextPrayer(SAMPLE_TIMINGS, midDay);
    expect(nextAsr.key).toBe('Asr');
    expect(nextAsr.isTomorrow).toBe(false);
    expect(nextAsr.remainingFormatted).toBe('02:35:00');

    const lateNight = new Date(2026, 4, 1, 22, 0, 0);
    const nextFajr = computeNextPrayer(SAMPLE_TIMINGS, lateNight);
    expect(nextFajr.key).toBe('Fajr');
    expect(nextFajr.isTomorrow).toBe(true);
    expect(nextFajr.remainingFormatted).toBe('07:00:00');
  });

  it('formats countdowns and prayer times for EN/AR and 12h/24h', () => {
    expect(formatCountdown(3661_000)).toBe('01:01:01');
    expect(formatPrayerTime('05:00', false, 'en')).toBe('5:00 AM');
    expect(formatPrayerTime('18:05', false, 'en')).toBe('6:05 PM');
    expect(formatPrayerTime('05:00', false, 'ar')).toBe('5:00 ص');
    expect(formatPrayerTime('18:05', false, 'ar')).toBe('6:05 م');
    expect(formatPrayerTime('18:05', true, 'ar')).toBe('18:05');
  });

  it('includes verified Makkah, Madinah, offline chime, and custom Adhan options and validates uploads', () => {
    const ids = ADHAN_VOICES.map((v) => v.id);
    expect(ids).toContain('makkah');
    expect(ids).toContain('madinah');
    expect(ids).toContain('chime');
    expect(ids).toContain('custom');
    expect(getAdhanVoiceLabel('makkah', 'ar')).toContain('مكة');
    expect(getAdhanVoiceLabel('madinah', 'ar')).toContain('المدينة');

    expect(validateAudioFile(new File(['a'], 'adhan.mp3', { type: 'audio/mpeg' })).valid).toBe(true);
    expect(validateAudioFile(new File(['a'], 'adhan.wav', { type: 'audio/wav' })).valid).toBe(true);
    expect(validateAudioFile(new File(['a'], 'doc.pdf', { type: 'application/pdf' })).valid).toBe(false);
    expect(
      validateAudioFile(
        new File([new Uint8Array(MAX_CUSTOM_AUDIO_BYTES + 1)], 'huge.mp3', { type: 'audio/mpeg' }),
      ).valid,
    ).toBe(false);
  });

  it('provides deterministic daily Quran verses and Adhkar with mode filtering and cycling', () => {
    const quranOnly = filterDhikrByMode('quran');
    const dhikrOnly = filterDhikrByMode('dhikr');
    expect(quranOnly.length).toBeGreaterThanOrEqual(5);
    expect(dhikrOnly.length).toBeGreaterThanOrEqual(5);
    expect(quranOnly.every((d) => d.type === 'quran')).toBe(true);
    expect(dhikrOnly.every((d) => d.type === 'dhikr')).toBe(true);
    expect(filterDhikrByMode('both').length).toBe(DHIKR_COLLECTION.length);

    const day1 = getDailyDhikr('quran', '2026-05-10');
    const day1Again = getDailyDhikr('quran', '2026-05-10');
    expect(day1.id).toBe(day1Again.id);

    const next = getNextDhikr('quran', day1.id);
    expect(next.id).not.toBe(day1.id);
    expect(getDhikrDisplayText(day1, 'ar').text).toBe(day1.textAr);
    expect(getDhikrDisplayText(day1, 'en').text).toBe(day1.textEn);
  });

  it('configures real Makkah & Madinah MP3s for offline saving and provides verified startup ayahs', () => {
    const makkah = ADHAN_VOICES.find((v) => v.id === 'makkah');
    const madinah = ADHAN_VOICES.find((v) => v.id === 'madinah');
    expect(makkah?.supportsOfflineSave).toBe(true);
    expect(madinah?.supportsOfflineSave).toBe(true);
    expect(makkah?.url).toMatch(/^https:\/\/.+\.mp3$/);
    expect(makkah?.fallbackUrl).toMatch(/^https:\/\/.+\.mp3$/);
    expect(madinah?.url).toMatch(/^https:\/\/.+\.mp3$/);
    expect(madinah?.fallbackUrl).toMatch(/^https:\/\/.+\.mp3$/);
    expect(getBuiltinAudioCacheId('makkah')).toBe('builtin:makkah');
    expect(getBuiltinAudioCacheId('madinah')).toBe('builtin:madinah');

    expect(STARTUP_AYAHS).toHaveLength(4);
    expect(STARTUP_AYAHS.every((a) => /^https:\/\/.+\.mp3$/.test(a.audioUrl))).toBe(true);
  });
});
