import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { WidgetProps } from '@/src/types';

interface WorldClockSettings extends Record<string, unknown> {
  zones?: string[];
}

const AVAILABLE_ZONES = [
  { zone: 'America/Los_Angeles', label: 'San Francisco' },
  { zone: 'America/New_York', label: 'New York' },
  { zone: 'Europe/London', label: 'London' },
  { zone: 'Europe/Berlin', label: 'Berlin' },
  { zone: 'Asia/Dubai', label: 'Dubai' },
  { zone: 'Asia/Kolkata', label: 'Bengaluru' },
  { zone: 'Asia/Tokyo', label: 'Tokyo' },
  { zone: 'Australia/Sydney', label: 'Sydney' },
];

export const WorldClockWidget: React.FC<WidgetProps<WorldClockSettings>> = ({
  settings,
  onUpdateSettings,
}) => {
  const [now, setNow] = useState(() => new Date());
  const zones = Array.isArray(settings.zones) && settings.zones.length > 0
    ? settings.zones
    : ['America/Los_Angeles', 'America/New_York', 'Europe/London', 'Asia/Tokyo'];

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const addZone = (zone: string) => {
    if (!zone || zones.includes(zone)) return;
    onUpdateSettings({ zones: [...zones, zone] });
  };

  const removeZone = (zone: string) => {
    if (zones.length <= 1) return;
    onUpdateSettings({ zones: zones.filter((z) => z !== zone) });
  };

  const unused = AVAILABLE_ZONES.filter((z) => !zones.includes(z.zone));

  return (
    <div className="flex h-full flex-col gap-2.5">
      {unused.length > 0 && (
        <div className="flex items-center justify-end gap-1.5">
          <select
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) addZone(e.target.value);
              e.target.value = '';
            }}
            aria-label="Add timezone"
            className="h-7 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs text-[var(--text-secondary)]"
          >
            <option value="" disabled>
              + Add city
            </option>
            {unused.map((u) => (
              <option key={u.zone} value={u.zone}>
                {u.label}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {zones.map((zone) => {
          const timeStr = new Intl.DateTimeFormat('en-US', {
            timeZone: zone,
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          }).format(now);
          const dateStr = new Intl.DateTimeFormat('en-US', {
            timeZone: zone,
            weekday: 'short',
            month: 'short',
            day: 'numeric',
          }).format(now);
          const cityLabel =
            AVAILABLE_ZONES.find((z) => z.zone === zone)?.label ??
            zone.split('/').pop()?.replace(/_/g, ' ') ??
            zone;

          return (
            <div
              key={zone}
              className="group/wc relative rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 p-2.5"
            >
              {zones.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeZone(zone)}
                  aria-label={`Remove ${cityLabel}`}
                  className="absolute right-1.5 top-1.5 opacity-0 group-hover/wc:opacity-100 text-[var(--text-muted)] hover:text-[var(--status-error)] cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
              <p className="truncate text-xs font-medium text-[var(--text-secondary)]">{cityLabel}</p>
              <p className="mt-1 font-mono text-lg font-semibold text-[var(--text-primary)] tabular-nums">
                {timeStr}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">{dateStr}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
