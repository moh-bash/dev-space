import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import type { WidgetProps, WidgetSettingsProps } from '@/src/types';

export interface PomodoroSettings extends Record<string, unknown> {
  focusMinutes?: number;
  breakMinutes?: number;
}

type Mode = 'focus' | 'break';

export interface PersistedPomodoroState {
  mode: Mode;
  running: boolean;
  targetEndAt: number | null;
  remainingSeconds: number;
  sessions: number;
  focusMinutes: number;
  breakMinutes: number;
}

export function getPomodoroStorageKey(instanceId: string): string {
  return `devspace.pomodoro.${instanceId}`;
}

function clampDuration(val: unknown, fallback: number, min: number, max: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

function playCompletionTone() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
  } catch {
    // Ignore audio context restrictions
  }
}

function readPersistedState(
  instanceId: string,
  focusMins: number,
  breakMins: number,
): PersistedPomodoroState {
  const defaultState: PersistedPomodoroState = {
    mode: 'focus',
    running: false,
    targetEndAt: null,
    remainingSeconds: focusMins * 60,
    sessions: 0,
    focusMinutes: focusMins,
    breakMinutes: breakMins,
  };

  try {
    if (typeof localStorage === 'undefined') return defaultState;
    const raw = localStorage.getItem(getPomodoroStorageKey(instanceId));
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw) as Partial<PersistedPomodoroState>;
    const mode: Mode = parsed.mode === 'break' ? 'break' : 'focus';
    const sessions = typeof parsed.sessions === 'number' && parsed.sessions >= 0 ? parsed.sessions : 0;

    if (parsed.running && typeof parsed.targetEndAt === 'number') {
      const remaining = Math.ceil((parsed.targetEndAt - Date.now()) / 1000);
      if (remaining > 0) {
        return {
          mode,
          running: true,
          targetEndAt: parsed.targetEndAt,
          remainingSeconds: remaining,
          sessions,
          focusMinutes: focusMins,
          breakMinutes: breakMins,
        };
      }
      // Timer elapsed while navigated away or closed: advance cleanly to next phase
      const nextMode: Mode = mode === 'focus' ? 'break' : 'focus';
      return {
        mode: nextMode,
        running: false,
        targetEndAt: null,
        remainingSeconds: (nextMode === 'focus' ? focusMins : breakMins) * 60,
        sessions: mode === 'focus' ? sessions + 1 : sessions,
        focusMinutes: focusMins,
        breakMinutes: breakMins,
      };
    }

    const durationChanged =
      parsed.focusMinutes !== focusMins || parsed.breakMinutes !== breakMins;
    const fallbackSeconds = (mode === 'focus' ? focusMins : breakMins) * 60;
    const remainingSeconds =
      !durationChanged &&
      typeof parsed.remainingSeconds === 'number' &&
      parsed.remainingSeconds >= 0
        ? parsed.remainingSeconds
        : fallbackSeconds;

    return {
      mode,
      running: false,
      targetEndAt: null,
      remainingSeconds,
      sessions,
      focusMinutes: focusMins,
      breakMinutes: breakMins,
    };
  } catch {
    return defaultState;
  }
}

function writePersistedState(instanceId: string, state: PersistedPomodoroState) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(getPomodoroStorageKey(instanceId), JSON.stringify(state));
  } catch {
    // Ignore storage quota / private mode restrictions
  }
}

export const PomodoroWidget: React.FC<WidgetProps<PomodoroSettings>> = ({ instance, settings }) => {
  const focusMins = clampDuration(settings.focusMinutes, 25, 5, 90);
  const breakMins = clampDuration(settings.breakMinutes, 5, 1, 30);

  const [timer, setTimer] = useState<PersistedPomodoroState>(() =>
    readPersistedState(instance.id, focusMins, breakMins),
  );

  // Sync persisted timer when settings change while paused
  useEffect(() => {
    setTimer((prev) => {
      if (prev.running) return prev;
      if (prev.focusMinutes === focusMins && prev.breakMinutes === breakMins) return prev;
      const next: PersistedPomodoroState = {
        ...prev,
        focusMinutes: focusMins,
        breakMinutes: breakMins,
        remainingSeconds: (prev.mode === 'focus' ? focusMins : breakMins) * 60,
      };
      writePersistedState(instance.id, next);
      return next;
    });
  }, [focusMins, breakMins, instance.id]);

  // Persist every meaningful transition
  useEffect(() => {
    writePersistedState(instance.id, timer);
  }, [instance.id, timer]);

  // Accurate wall-clock tick loop without calling setState inside another setState updater
  useEffect(() => {
    if (!timer.running || !timer.targetEndAt) return;

    const tick = () => {
      const remaining = Math.ceil((timer.targetEndAt! - Date.now()) / 1000);
      if (remaining <= 0) {
        playCompletionTone();
        setTimer((prev) => {
          const nextMode: Mode = prev.mode === 'focus' ? 'break' : 'focus';
          return {
            mode: nextMode,
            running: false,
            targetEndAt: null,
            remainingSeconds: (nextMode === 'focus' ? focusMins : breakMins) * 60,
            sessions: prev.mode === 'focus' ? prev.sessions + 1 : prev.sessions,
            focusMinutes: focusMins,
            breakMinutes: breakMins,
          };
        });
      } else {
        setTimer((prev) =>
          prev.remainingSeconds === remaining ? prev : { ...prev, remainingSeconds: remaining },
        );
      }
    };

    const interval = setInterval(tick, 500);
    return () => clearInterval(interval);
  }, [timer.running, timer.targetEndAt, focusMins, breakMins]);

  const toggleRunning = () => {
    setTimer((prev) => {
      if (prev.running) {
        const remaining = prev.targetEndAt
          ? Math.max(1, Math.ceil((prev.targetEndAt - Date.now()) / 1000))
          : prev.remainingSeconds;
        return {
          ...prev,
          running: false,
          targetEndAt: null,
          remainingSeconds: remaining,
        };
      }
      const secs =
        prev.remainingSeconds > 0
          ? prev.remainingSeconds
          : (prev.mode === 'focus' ? focusMins : breakMins) * 60;
      return {
        ...prev,
        running: true,
        targetEndAt: Date.now() + secs * 1000,
        remainingSeconds: secs,
      };
    });
  };

  const switchMode = (nextMode: Mode) => {
    setTimer((prev) => ({
      ...prev,
      mode: nextMode,
      running: false,
      targetEndAt: null,
      remainingSeconds: (nextMode === 'focus' ? focusMins : breakMins) * 60,
      focusMinutes: focusMins,
      breakMinutes: breakMins,
    }));
  };

  const mins = Math.floor(timer.remainingSeconds / 60);
  const secs = timer.remainingSeconds % 60;
  const total = (timer.mode === 'focus' ? focusMins : breakMins) * 60;
  const pct = total > 0 ? Math.min(100, Math.max(0, ((total - timer.remainingSeconds) / total) * 100)) : 0;

  return (
    <div className="flex h-full flex-col justify-between gap-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-[var(--radius-control)] bg-[var(--bg-secondary)] p-0.5">
          <button
            type="button"
            onClick={() => switchMode('focus')}
            className={`rounded px-2 py-1 text-xs font-medium cursor-pointer transition-colors ${
              timer.mode === 'focus'
                ? 'bg-[var(--bg-card)] text-[var(--text-primary)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Focus
          </button>
          <button
            type="button"
            onClick={() => switchMode('break')}
            className={`rounded px-2 py-1 text-xs font-medium cursor-pointer transition-colors ${
              timer.mode === 'break'
                ? 'bg-[var(--bg-card)] text-[var(--text-primary)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Break
          </button>
        </div>
        <span className="text-xs text-[var(--text-muted)] tabular-nums">
          {timer.sessions} done
        </span>
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-3xl font-semibold text-[var(--text-primary)] tabular-nums">
          {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleRunning}
            aria-label={timer.running ? 'Pause timer' : 'Start timer'}
            className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-hover)] cursor-pointer"
          >
            {timer.running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => switchMode(timer.mode)}
            aria-label="Reset timer"
            className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-secondary)]">
        <div
          className="h-full bg-[var(--accent-primary)] transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

export const PomodoroSettingsPanel: React.FC<WidgetSettingsProps<PomodoroSettings>> = ({
  settings,
  onChange,
}) => (
  <div className="space-y-3 text-sm">
    <label className="block">
      <span className="text-xs text-[var(--text-secondary)]">Focus duration (minutes)</span>
      <input
        type="number"
        min={5}
        max={90}
        value={clampDuration(settings.focusMinutes, 25, 5, 90)}
        onChange={(e) => onChange({ focusMinutes: clampDuration(e.target.value, 25, 5, 90) })}
        className="mt-1 h-8 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 text-sm text-[var(--text-primary)]"
      />
    </label>
    <label className="block">
      <span className="text-xs text-[var(--text-secondary)]">Break duration (minutes)</span>
      <input
        type="number"
        min={1}
        max={30}
        value={clampDuration(settings.breakMinutes, 5, 1, 30)}
        onChange={(e) => onChange({ breakMinutes: clampDuration(e.target.value, 5, 1, 30) })}
        className="mt-1 h-8 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 text-sm text-[var(--text-primary)]"
      />
    </label>
  </div>
);
