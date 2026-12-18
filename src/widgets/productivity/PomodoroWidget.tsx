import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import type { WidgetProps, WidgetSettingsProps } from '@/src/types';

export interface PomodoroSettings extends Record<string, unknown> {
  focusMinutes?: number;
  breakMinutes?: number;
}

type Mode = 'focus' | 'break';

function playCompletionTone() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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

export const PomodoroWidget: React.FC<WidgetProps<PomodoroSettings>> = ({ settings }) => {
  const focusMins = Number(settings.focusMinutes ?? 25);
  const breakMins = Number(settings.breakMinutes ?? 5);

  const [mode, setMode] = useState<Mode>('focus');
  const [secondsLeft, setSecondsLeft] = useState(focusMins * 60);
  const [running, setRunning] = useState(false);
  const [sessions, setSessions] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!running) {
      setSecondsLeft((mode === 'focus' ? focusMins : breakMins) * 60);
    }
  }, [focusMins, breakMins]);

  useEffect(() => {
    if (!running) return;
    intervalRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          playCompletionTone();
          setRunning(false);
          if (mode === 'focus') {
            setSessions((s) => s + 1);
            setMode('break');
            return breakMins * 60;
          } else {
            setMode('focus');
            return focusMins * 60;
          }
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [running, mode, focusMins, breakMins]);

  const switchMode = (nextMode: Mode) => {
    setRunning(false);
    setMode(nextMode);
    setSecondsLeft((nextMode === 'focus' ? focusMins : breakMins) * 60);
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const total = (mode === 'focus' ? focusMins : breakMins) * 60;
  const pct = total > 0 ? ((total - secondsLeft) / total) * 100 : 0;

  return (
    <div className="flex h-full flex-col justify-between gap-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-[var(--radius-control)] bg-[var(--bg-secondary)] p-0.5">
          <button
            type="button"
            onClick={() => switchMode('focus')}
            className={`rounded px-2 py-1 text-xs font-medium cursor-pointer transition-colors ${
              mode === 'focus'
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
              mode === 'break'
                ? 'bg-[var(--bg-card)] text-[var(--text-primary)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Break
          </button>
        </div>
        <span className="text-xs text-[var(--text-muted)] tabular-nums">
          {sessions} done
        </span>
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-3xl font-semibold text-[var(--text-primary)] tabular-nums">
          {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setRunning(!running)}
            aria-label={running ? 'Pause timer' : 'Start timer'}
            className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-hover)] cursor-pointer"
          >
            {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => switchMode(mode)}
            aria-label="Reset timer"
            className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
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
        value={Number(settings.focusMinutes ?? 25)}
        onChange={(e) => onChange({ focusMinutes: Math.max(5, Number(e.target.value) || 25) })}
        className="mt-1 h-8 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 text-sm text-[var(--text-primary)]"
      />
    </label>
    <label className="block">
      <span className="text-xs text-[var(--text-secondary)]">Break duration (minutes)</span>
      <input
        type="number"
        min={1}
        max={30}
        value={Number(settings.breakMinutes ?? 5)}
        onChange={(e) => onChange({ breakMinutes: Math.max(1, Number(e.target.value) || 5) })}
        className="mt-1 h-8 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 text-sm text-[var(--text-primary)]"
      />
    </label>
  </div>
);
