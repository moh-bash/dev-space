import React, { useEffect, useMemo, useState } from 'react';
import { MapPin, Settings2 } from 'lucide-react';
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
import { ErrorState, SkeletonRows } from '@/src/components/ui/Primitives';
import type { WidgetProps } from '@/src/types';

interface PrayerWidgetSettings extends Record<string, unknown> {
  showAll?: boolean;
  showCountdown?: boolean;
  showNextTime?: boolean;
}

export const PrayerTimesWidget: React.FC<WidgetProps<PrayerWidgetSettings>> = ({
  settings,
  onUpdateSettings,
  refreshSignal,
}) => {
  const { preferences, openSettingsTab } = useAppStore();
  const lang = preferences.language ?? 'en';
  const isAr = lang === 'ar';
  const use24h = preferences.clockFormat24h ?? false;

  const mode = preferences.prayerLocationMode ?? 'manual';
  const country = preferences.prayerCountry || 'Saudi Arabia';
  const city = preferences.prayerCity || 'Makkah';
  const lat = preferences.prayerLat;
  const lon = preferences.prayerLon;
  const method = preferences.prayerMethod ?? 4;
  const school = preferences.prayerSchool ?? 0;

  const showAll = settings.showAll ?? (preferences.prayerShowAllTimes ?? true);
  const showCountdown = settings.showCountdown ?? (preferences.prayerShowCountdown ?? true);
  const showNextTime = settings.showNextTime ?? (preferences.prayerShowNextTime ?? true);

  const [data, setData] = useState<PrayerTimesData | null>(() =>
    getCachedPrayerTimes(
      buildPrayerCacheKey({
        dateKey: getTodayDateKey(),
        mode,
        city,
        country,
        lat,
        lon,
        method,
        school,
      }),
    ),
  );
  const [loading, setLoading] = useState(!data);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());

  const load = async (force = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchPrayerTimes({
        mode,
        city,
        country,
        lat,
        lon,
        method,
        school,
        forceRefresh: force,
      });
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذر تحميل أوقات الصلاة'
            : 'Unable to load prayer times',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(refreshSignal > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, city, country, lat, lon, method, school, refreshSignal]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const nextPrayer = useMemo(() => {
    if (!data) return null;
    return computeNextPrayer(data.timings, now);
  }, [data, now]);

  if (loading && !data) {
    return <SkeletonRows rows={3} />;
  }

  if (error && !data) {
    return <ErrorState message={error} onRetry={() => void load(true)} />;
  }

  return (
    <div className="flex h-full flex-col gap-3">
      {/* Header Next Prayer Card */}
      <div className="rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--accent-primary)]/10 p-3">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="h-3 w-3 shrink-0 text-[var(--accent-primary)]" />
            <span className="truncate">{city || country}</span>
          </span>
          <button
            type="button"
            onClick={() => openSettingsTab('prayer')}
            title={isAr ? 'إعدادات الصلاة' : 'Prayer settings'}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] hover:bg-[var(--bg-card)]/60 hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Settings2 className="h-3 w-3" />
          </button>
        </div>

        {nextPrayer && data && (
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-[10px] text-[var(--text-muted)]">
                {isAr ? 'الصلاة القادمة' : 'Next Prayer'}
              </p>
              <p className="font-display text-lg font-bold text-[var(--text-primary)]">
                {isAr ? PRAYER_LABELS[nextPrayer.key].ar : PRAYER_LABELS[nextPrayer.key].en}
              </p>
            </div>
            <div className="text-end">
              {showNextTime && (
                <p dir="ltr" className="font-mono text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                  {formatPrayerTime(data.timings[nextPrayer.key], use24h, lang)}
                </p>
              )}
              {showCountdown && (
                <p dir="ltr" className="font-mono text-xs font-semibold text-[var(--accent-primary)] tabular-nums">
                  {nextPrayer.remainingFormatted}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Inline display toggles */}
      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
        <button
          type="button"
          onClick={() => onUpdateSettings({ showCountdown: !showCountdown })}
          className={`rounded-md border px-2 py-1 cursor-pointer transition-colors ${
            showCountdown
              ? 'border-[var(--accent-primary)]/45 bg-[var(--accent-primary)]/15 text-[var(--text-primary)]'
              : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
          }`}
        >
          {isAr ? 'العد التنازلي' : 'Countdown'}
        </button>
        <button
          type="button"
          onClick={() => onUpdateSettings({ showNextTime: !showNextTime })}
          className={`rounded-md border px-2 py-1 cursor-pointer transition-colors ${
            showNextTime
              ? 'border-[var(--accent-primary)]/45 bg-[var(--accent-primary)]/15 text-[var(--text-primary)]'
              : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
          }`}
        >
          {isAr ? 'وقت القادمة' : 'Next Time'}
        </button>
        <button
          type="button"
          onClick={() => onUpdateSettings({ showAll: !showAll })}
          className={`rounded-md border px-2 py-1 cursor-pointer transition-colors ${
            showAll
              ? 'border-[var(--accent-primary)]/45 bg-[var(--accent-primary)]/15 text-[var(--text-primary)]'
              : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
          }`}
        >
          {isAr ? 'كل الأوقات' : 'All Times'}
        </button>
      </div>

      {/* All daily prayer times */}
      {showAll && data && (
        <div className="grid grid-cols-2 gap-1.5 overflow-y-auto">
          {DISPLAY_PRAYERS.map((key) => {
            const isNext = nextPrayer?.key === key;
            return (
              <div
                key={key}
                className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs ${
                  isNext
                    ? 'border-[var(--accent-primary)]/45 bg-[var(--accent-primary)]/15 text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)]/55 text-[var(--text-secondary)]'
                }`}
              >
                <span className="truncate font-medium">
                  {isAr ? PRAYER_LABELS[key].ar : PRAYER_LABELS[key].en}
                </span>
                <span dir="ltr" className="font-mono text-[11px] font-semibold tabular-nums">
                  {formatPrayerTime(data.timings[key], use24h, lang)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
