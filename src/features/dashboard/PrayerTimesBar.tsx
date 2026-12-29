import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  MapPin,
  RefreshCw,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAppStore } from '@/src/stores/appStore';
import {
  DISPLAY_PRAYERS,
  PRAYER_LABELS,
  buildPrayerCacheKey,
  computeNextPrayer,
  fetchPrayerTimes,
  formatPrayerTime,
  getCachedPrayerTimes,
  getTodayDateKey,
  type PrayerTimesData,
} from '@/src/lib/prayerTimes';
import {
  playAdhan,
  stopAdhan,
  subscribeAdhanPlaying,
} from '@/src/lib/adhanAudio';
import { t } from '@/src/lib/i18n';

const PLAYED_PREFIX = 'devspace.adhanPlayed:';

export const PrayerTimesBar: React.FC = () => {
  const {
    preferences,
    customAdhanAudio,
    updatePreferences,
    openSettingsTab,
    addToast,
  } = useAppStore();

  const lang = preferences.language ?? 'en';
  const isAr = lang === 'ar';
  const copy = t(lang);
  const use24h = preferences.clockFormat24h ?? false;

  const prayerEnabled = preferences.prayerEnabled ?? true;
  const showCountdown = preferences.prayerShowCountdown ?? true;
  const showNextTime = preferences.prayerShowNextTime ?? true;
  const showAllTimes = preferences.prayerShowAllTimes ?? true;
  const mode = preferences.prayerLocationMode ?? 'manual';
  const country = preferences.prayerCountry || 'Saudi Arabia';
  const city = preferences.prayerCity || 'Makkah';
  const lat = preferences.prayerLat;
  const lon = preferences.prayerLon;
  const method = preferences.prayerMethod ?? 4;
  const school = preferences.prayerSchool ?? 0;
  const adhanEnabled = preferences.adhanEnabled ?? true;
  const adhanVoice = preferences.adhanVoice ?? 'makkah';
  const adhanVolume = preferences.adhanVolume ?? 0.85;
  const customAudioId = preferences.adhanCustomAudioId;

  const [data, setData] = useState<PrayerTimesData | null>(() => {
    const key = buildPrayerCacheKey({
      dateKey: getTodayDateKey(),
      mode,
      city,
      country,
      lat,
      lon,
      method,
      school,
    });
    return getCachedPrayerTimes(key);
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [playing, setPlaying] = useState(false);
  const lastTriggerRef = useRef<string>('');

  const customAudio = useMemo(() => {
    const uploaded = customAdhanAudio.filter((a) => !a.id.startsWith('builtin:'));
    return uploaded.find((a) => a.id === customAudioId) ?? uploaded[0] ?? null;
  }, [customAdhanAudio, customAudioId]);

  useEffect(() => subscribeAdhanPlaying(setPlaying), []);

  const loadTimes = async (forceRefresh = false) => {
    setLoading(true);
    setError(false);
    try {
      const result = await fetchPrayerTimes({
        mode,
        city,
        country,
        lat,
        lon,
        method,
        school,
        forceRefresh,
      });
      setData(result);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!prayerEnabled) return;
    void loadTimes(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prayerEnabled, mode, city, country, lat, lon, method, school]);

  // Live 1-second tick for countdown & Adhan trigger
  useEffect(() => {
    if (!prayerEnabled) return;
    const id = window.setInterval(() => {
      const current = new Date();
      setNow(current);

      // Re-fetch automatically after midnight
      const todayKey = getTodayDateKey(current);
      if (data && data.dateKey !== todayKey) {
        void loadTimes(false);
      }
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prayerEnabled, data?.dateKey]);

  const nextPrayer = useMemo(() => {
    if (!data) return null;
    return computeNextPrayer(data.timings, now);
  }, [data, now]);

  // Automatically trigger Adhan at the exact minute a prayer begins (once per prayer per day)
  useEffect(() => {
    if (!prayerEnabled || !adhanEnabled || !data) return;
    const dateKey = getTodayDateKey(now);
    const currentHhMm = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes(),
    ).padStart(2, '0')}`;

    const match = (['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const).find(
      (k) => data.timings[k] === currentHhMm,
    );
    if (!match || now.getSeconds() > 2) return;

    const triggerKey = `${dateKey}:${match}`;
    if (lastTriggerRef.current === triggerKey) return;
    try {
      if (localStorage.getItem(`${PLAYED_PREFIX}${triggerKey}`)) return;
      localStorage.setItem(`${PLAYED_PREFIX}${triggerKey}`, '1');
    } catch {
      // ignore storage errors
    }
    lastTriggerRef.current = triggerKey;

    const prayerLabel = isAr ? PRAYER_LABELS[match].ar : PRAYER_LABELS[match].en;
    void playAdhan({ voiceId: adhanVoice, volume: adhanVolume, customAudio }).then((res) => {
      if (!res.ok && !res.blockedByAutoplay) {
        addToast({
          title: copy.adhanTimeNow(prayerLabel),
          description:
            res.error ??
            (isAr
              ? 'تعذر تشغيل ملف الأذان. تحقق من الاتصال أو احفظ الصوت محلياً من الإعدادات.'
              : 'Unable to play Adhan audio. Check connection or save it locally in Settings.'),
          variant: 'error',
        });
        return;
      }
      addToast({
        title: copy.adhanTimeNow(prayerLabel),
        description: res.blockedByAutoplay
          ? isAr
            ? 'اضغط زر الصوت في شريط الصلاة لتشغيل الأذان.'
            : 'Click the sound icon in the prayer bar to play Adhan.'
          : `${city}, ${country}`,
        variant: 'info',
      });
    });
  }, [
    now,
    data,
    prayerEnabled,
    adhanEnabled,
    adhanVoice,
    adhanVolume,
    customAudio,
    addToast,
    city,
    country,
    copy,
    isAr,
  ]);

  if (!prayerEnabled) return null;

  const locationDisplay =
    mode === 'auto' && !city
      ? `${lat?.toFixed(2) ?? ''}, ${lon?.toFixed(2) ?? ''}`
      : city || country;

  const handleToggleAdhan = () => {
    void updatePreferences({ adhanEnabled: !adhanEnabled });
  };

  const handlePreviewOrStop = async () => {
    if (playing) {
      stopAdhan();
      return;
    }
    const res = await playAdhan({ voiceId: adhanVoice, volume: adhanVolume, customAudio });
    if (!res.ok && !res.blockedByAutoplay) {
      addToast({
        title: isAr ? 'تعذر تشغيل صوت الأذان' : 'Unable to play Adhan audio',
        description: res.error,
        variant: 'error',
      });
    } else if (res.usedFallback) {
      addToast({
        title: isAr ? 'تم تشغيل النسخة الاحتياطية للأذان' : 'Played backup Adhan recording',
        variant: 'info',
      });
    }
  };

  return (
    <section
      aria-label={isAr ? 'أوقات الصلاة' : 'Prayer Times'}
      className="mx-auto w-full max-w-4xl"
    >
      <div className="ds-glass rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 space-y-2.5">
        {/* Top Row: Next Prayer Countdown + Location + Audio Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {nextPrayer ? (
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[var(--accent-primary)] animate-pulse" />
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {copy.prayerNextLabel}:
                </span>
                <span className="font-display text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                  {isAr ? PRAYER_LABELS[nextPrayer.key].ar : PRAYER_LABELS[nextPrayer.key].en}
                </span>
                {showNextTime && data && (
                  <span
                    dir="ltr"
                    className="rounded-lg bg-white/[0.06] border border-[var(--border-subtle)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--text-primary)] tabular-nums"
                  >
                    {formatPrayerTime(data.timings[nextPrayer.key], use24h, lang)}
                  </span>
                )}
                {showCountdown && (
                  <span
                    dir="ltr"
                    className="rounded-lg bg-[var(--accent-primary)]/18 px-2 py-0.5 font-mono text-xs font-semibold text-[var(--accent-primary)] tabular-nums"
                  >
                    {nextPrayer.remainingFormatted}
                  </span>
                )}
              </div>
            ) : (
              <span className="text-xs text-[var(--text-secondary)]">
                {loading
                  ? isAr
                    ? 'جارٍ تحميل أوقات الصلاة...'
                    : 'Loading prayer times...'
                  : error
                    ? copy.prayerOfflineFallback
                    : copy.prayerNextLabel}
              </span>
            )}

            {data && (isAr ? data.hijriDateAr : data.hijriDateEn) && (
              <span className="hidden md:inline text-[11px] text-[var(--text-muted)]">
                · {isAr ? data.hijriDateAr : data.hijriDateEn}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => openSettingsTab('prayer')}
              title={copy.prayerChangeLocation}
              className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card)]/60 hover:text-[var(--text-primary)] cursor-pointer transition-colors"
            >
              <MapPin className="h-3 w-3 text-[var(--accent-primary)]" />
              <span className="max-w-[120px] truncate">{locationDisplay}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleAdhan}
              title={adhanEnabled ? copy.adhanEnableToggle : copy.adhanTitle}
              aria-label={adhanEnabled ? 'Mute Adhan' : 'Enable Adhan'}
              className={`flex h-7 w-7 items-center justify-center rounded-lg cursor-pointer transition-colors ${
                adhanEnabled
                  ? 'text-[var(--accent-primary)] bg-[var(--accent-primary)]/12 hover:bg-[var(--accent-primary)]/20'
                  : 'text-[var(--text-muted)] hover:bg-[var(--bg-card)]/60'
              }`}
            >
              {adhanEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            </button>

            {playing ? (
              <button
                type="button"
                onClick={() => void handlePreviewOrStop()}
                aria-label={copy.adhanStop}
                className="inline-flex h-7 items-center gap-1 rounded-lg bg-[var(--status-error)]/15 px-2 text-[11px] font-medium text-[var(--status-error)] cursor-pointer"
              >
                <Square className="h-3 w-3 fill-current" />
                <span>{copy.adhanStop}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void loadTimes(true)}
                title={copy.refresh}
                aria-label="Refresh prayer times"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-card)]/60 hover:text-[var(--text-primary)] cursor-pointer transition-colors"
              >
                <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
              </button>
            )}
            {data && (
              <button
                type="button"
                onClick={() => void updatePreferences({ prayerShowAllTimes: !showAllTimes })}
                title={
                  showAllTimes
                    ? isAr
                      ? 'طي الأوقات وإظهار الصلاة القادمة فقط'
                      : 'Collapse to next prayer only'
                    : isAr
                      ? 'إظهار جميع أوقات الصلاة'
                      : 'Show all daily prayer times'
                }
                aria-expanded={showAllTimes}
                aria-label={
                  showAllTimes
                    ? isAr
                      ? 'طي أوقات الصلاة'
                      : 'Collapse prayer times'
                    : isAr
                      ? 'توسيع أوقات الصلاة'
                      : 'Expand prayer times'
                }
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-white/[0.04] px-2 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card)]/70 hover:text-[var(--text-primary)] cursor-pointer transition-colors"
              >
                {showAllTimes ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{isAr ? 'طي' : 'Compact'}</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{isAr ? 'الكل' : 'All'}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Bottom Row: All 5 Daily Prayers + Sunrise (optional) */}
        {data && showAllTimes && (
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {DISPLAY_PRAYERS.map((key) => {
              const isNext = nextPrayer?.key === key;
              return (
                <div
                  key={key}
                  className={`flex flex-col items-center rounded-xl px-2 py-1.5 text-center transition-colors ${
                    isNext
                      ? 'bg-[var(--accent-primary)]/20 border border-[var(--accent-primary)]/45'
                      : 'bg-white/[0.03] border border-transparent'
                  }`}
                >
                  <span
                    className={`text-[10px] font-medium ${
                      isNext ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {isAr ? PRAYER_LABELS[key].ar : PRAYER_LABELS[key].en}
                  </span>
                  <span
                    dir="ltr"
                    className={`font-mono text-xs font-semibold tabular-nums ${
                      isNext ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {formatPrayerTime(data.timings[key], use24h, lang)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
