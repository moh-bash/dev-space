import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { useAppStore } from '@/src/stores/appStore';
import { t } from '@/src/lib/i18n';

export const StartHero: React.FC = () => {
  const lang = useAppStore((s) => s.preferences.language ?? 'en');
  const displayName = useAppStore((s) => s.preferences.displayName?.trim() ?? '');
  const clockFormat24h = useAppStore((s) => s.preferences.clockFormat24h ?? false);
  const showClockSeconds = useAppStore((s) => s.preferences.showClockSeconds ?? false);
  const copy = t(lang);

  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = showClockSeconds ? 1000 : 15_000;
    const id = window.setInterval(() => setNow(new Date()), interval);
    return () => window.clearInterval(id);
  }, [showClockSeconds]);

  const hour = now.getHours();
  const greeting =
    hour < 5
      ? copy.greetingLate
      : hour < 12
        ? copy.greetingMorning
        : hour < 18
          ? copy.greetingAfternoon
          : copy.greetingEvening;

  const timePattern = clockFormat24h
    ? showClockSeconds
      ? 'HH:mm:ss'
      : 'HH:mm'
    : showClockSeconds
      ? 'h:mm:ss'
      : 'h:mm';

  const formattedTime = format(now, timePattern);
  const meridiem = clockFormat24h
    ? ''
    : lang === 'ar'
      ? hour < 12
        ? 'ص'
        : 'م'
      : format(now, 'a');

  const formattedDate = format(now, lang === 'ar' ? 'EEEE، d MMMM' : 'EEEE, MMMM d', {
    locale: lang === 'ar' ? ar : undefined,
  });

  return (
    <section
      aria-label="Greeting and clock"
      className="flex flex-col items-center pt-4 pb-1 text-center select-none sm:pt-8"
    >
      <p className="ds-hero-sub font-display text-sm font-medium text-[var(--text-secondary)]">
        {greeting}
        {displayName ? `${lang === 'ar' ? '، ' : ', '}${displayName}` : ''}
      </p>

      <div className="mt-0.5 flex items-baseline justify-center gap-2.5" dir="ltr">
        <time
          dateTime={now.toISOString()}
          className="ds-hero-text font-display text-5xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums sm:text-6xl"
        >
          {formattedTime}
        </time>
        {meridiem && (
          <span className="ds-hero-sub font-display text-base font-medium text-[var(--text-muted)] uppercase sm:text-lg">
            {meridiem}
          </span>
        )}
      </div>

      <p className="ds-hero-sub mt-1.5 text-xs sm:text-sm text-[var(--text-secondary)]">
        {formattedDate}
        <span className="mx-2 opacity-50" aria-hidden="true">
          ·
        </span>
        <span className="opacity-85">{copy.subtitle}</span>
      </p>
    </section>
  );
};
