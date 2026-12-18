import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import type { WidgetProps, WidgetSettingsProps } from '@/src/types';

export interface DigitalClockSettings extends Record<string, unknown> {
  format24h?: boolean;
  showSeconds?: boolean;
}

export const DigitalClockWidget: React.FC<WidgetProps<DigitalClockSettings>> = ({
  settings,
  onUpdateSettings,
}) => {
  const [now, setNow] = useState(() => new Date());
  const format24h = settings.format24h ?? false;
  const showSeconds = settings.showSeconds ?? true;

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const pattern = format24h
    ? showSeconds
      ? 'HH:mm:ss'
      : 'HH:mm'
    : showSeconds
      ? 'hh:mm:ss'
      : 'hh:mm';

  return (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-3xl font-semibold tracking-tight text-[var(--text-primary)] tabular-nums">
            {format(now, pattern)}
          </span>
          {!format24h && (
            <span className="font-mono text-xs font-medium text-[var(--accent-cyan)]">
              {format(now, 'a')}
            </span>
          )}
        </div>
        <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
          {format(now, 'EEEE, MMMM d, yyyy')}
        </p>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-xs text-[var(--text-muted)]">
        <span>{Intl.DateTimeFormat().resolvedOptions().timeZone}</span>
        <button
          type="button"
          onClick={() => onUpdateSettings({ format24h: !format24h })}
          className="font-mono text-[var(--text-secondary)] hover:text-[var(--accent-primary)] cursor-pointer"
        >
          {format24h ? '24H' : '12H'}
        </button>
      </div>
    </div>
  );
};

export const DigitalClockSettingsPanel: React.FC<WidgetSettingsProps<DigitalClockSettings>> = ({
  settings,
  onChange,
}) => (
  <div className="space-y-3 text-sm">
    <label className="flex items-center justify-between">
      <span className="text-[var(--text-secondary)]">24-hour clock</span>
      <input
        type="checkbox"
        checked={Boolean(settings.format24h)}
        onChange={(e) => onChange({ format24h: e.target.checked })}
      />
    </label>
    <label className="flex items-center justify-between">
      <span className="text-[var(--text-secondary)]">Show seconds</span>
      <input
        type="checkbox"
        checked={settings.showSeconds ?? true}
        onChange={(e) => onChange({ showSeconds: e.target.checked })}
      />
    </label>
  </div>
);
