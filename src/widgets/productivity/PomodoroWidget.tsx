import React, { useEffect, useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
  Activity,
  CloudRain,
  Maximize2,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import {
  AMBIENT_OPTIONS,
  getAmbientState,
  setAmbientVolume,
  startAmbient,
  subscribeAmbient,
  type AmbientSoundId,
} from '@/src/lib/ambientAudio';
import {
  fetchActivityWatchToday,
  formatDurationShort,
  pushPomodoroToActivityWatch,
} from '@/src/lib/activityWatch';
import { useAppStore } from '@/src/stores/appStore';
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

function getFocusGoalKey(instanceId: string): string {
  return `devspace.pomodoro.goal.${instanceId}`;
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

function AmbientIcon({ id, className }: { id: AmbientSoundId; className?: string }) {
  if (id === 'rain') return <CloudRain className={className} />;
  if (id === 'night') return <Moon className={className} />;
  if (id === 'white') return <Wind className={className} />;
  return <VolumeX className={className} />;
}

export const PomodoroWidget: React.FC<WidgetProps<PomodoroSettings>> = ({ instance, settings }) => {
  const preferences = useAppStore((s) => s.preferences);
  const lang = preferences.language ?? 'en';
  const isAr = lang === 'ar';

  const focusMins = clampDuration(settings.focusMinutes, 25, 5, 90);
  const breakMins = clampDuration(settings.breakMinutes, 5, 1, 30);

  const [timer, setTimer] = useState<PersistedPomodoroState>(() =>
    readPersistedState(instance.id, focusMins, breakMins),
  );
  const [focusOpen, setFocusOpen] = useState(false);
  const [awTodaySeconds, setAwTodaySeconds] = useState<number | null>(null);
  const [focusTask, setFocusTask] = useState(() => {
    try {
      return typeof localStorage !== 'undefined'
        ? localStorage.getItem(getFocusGoalKey(instance.id)) ?? ''
        : '';
    } catch {
      return '';
    }
  });
  const [ambient, setAmbient] = useState<{ sound: AmbientSoundId; volume: number }>(() =>
    getAmbientState(),
  );

  useEffect(
    () => subscribeAmbient((sound, volume) => setAmbient({ sound, volume })),
    [],
  );

  useEffect(() => {
    if (!focusOpen || !preferences.activityWatchEnabled) {
      setAwTodaySeconds(null);
      return;
    }
    let active = true;
    void fetchActivityWatchToday(preferences.activityWatchUrl).then((res) => {
      if (active && res.ok) setAwTodaySeconds(res.data.totalSeconds);
    });
    return () => {
      active = false;
    };
  }, [focusOpen, preferences.activityWatchEnabled, preferences.activityWatchUrl]);

  useEffect(() => {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(getFocusGoalKey(instance.id), focusTask);
      }
    } catch {
      // ignore
    }
  }, [focusTask, instance.id]);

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

  useEffect(() => {
    writePersistedState(instance.id, timer);
  }, [instance.id, timer]);

  useEffect(() => {
    if (!timer.running || !timer.targetEndAt) return;

    const tick = () => {
      const remaining = Math.ceil((timer.targetEndAt! - Date.now()) / 1000);
      if (remaining <= 0) {
        playCompletionTone();
        const completedFocus = timer.mode === 'focus';
        if (
          completedFocus &&
          preferences.activityWatchEnabled &&
          (preferences.activityWatchSyncPomodoro ?? true)
        ) {
          void pushPomodoroToActivityWatch(preferences.activityWatchUrl, {
            durationSeconds: focusMins * 60,
            label: focusTask,
          });
        }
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
  }, [
    timer.running,
    timer.targetEndAt,
    timer.mode,
    focusMins,
    breakMins,
    focusTask,
    preferences.activityWatchEnabled,
    preferences.activityWatchSyncPomodoro,
    preferences.activityWatchUrl,
  ]);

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
  const timeFormatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  // Circular ring math for Focus Mode modal
  const radius = 92;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  return (
    <div className="flex h-full flex-col justify-between gap-2">
      {/* Top Row: Mode Switcher + Session Count + Focus Mode Button */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-0.5 rounded-[var(--radius-control)] bg-[var(--bg-secondary)] p-0.5">
          <button
            type="button"
            onClick={() => switchMode('focus')}
            className={`rounded px-2 py-1 text-xs font-medium cursor-pointer transition-colors ${
              timer.mode === 'focus'
                ? 'bg-[var(--bg-card)] text-[var(--text-primary)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {isAr ? 'تركيز' : 'Focus'}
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
            {isAr ? 'استراحة' : 'Break'}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
            {isAr ? `${timer.sessions} مكتملة` : `${timer.sessions} done`}
          </span>
          <button
            type="button"
            onClick={() => setFocusOpen(true)}
            title={isAr ? 'وضع التركيز بملء الشاشة' : 'Enter Focus Mode'}
            aria-label={isAr ? 'وضع التركيز' : 'Enter focus mode'}
            className="flex h-6 w-6 items-center justify-center rounded-md border border-[var(--accent-primary)]/35 bg-[var(--accent-primary)]/12 text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/22 cursor-pointer transition-colors"
          >
            <Maximize2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Main Clock + Controls */}
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-3xl font-semibold text-[var(--text-primary)] tabular-nums">
          {timeFormatted}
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

      {/* Quick Ambient Sound Row */}
      <div className="flex items-center justify-between gap-1">
        <div className="flex items-center gap-1">
          {AMBIENT_OPTIONS.map((opt) => {
            const active = ambient.sound === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                title={isAr ? opt.labelAr : opt.labelEn}
                aria-label={isAr ? opt.labelAr : opt.labelEn}
                aria-pressed={active}
                onClick={() => startAmbient(opt.id, ambient.volume)}
                className={`flex h-6 w-6 items-center justify-center rounded-md border cursor-pointer transition-colors ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/18 text-[var(--accent-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <AmbientIcon id={opt.id} className="h-3 w-3" />
              </button>
            );
          })}
        </div>
        {ambient.sound !== 'off' && (
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.05}
            value={ambient.volume}
            aria-label={isAr ? 'صوت الخلفية المحيطي' : 'Ambient volume'}
            onChange={(e) => setAmbientVolume(Number(e.target.value))}
            className="w-16 accent-[var(--accent-primary)]"
          />
        )}
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-secondary)]">
        <div
          className="h-full bg-[var(--accent-primary)] transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Centered Full Focus Mode Sanctuary Modal */}
      <DialogPrimitive.Root open={focusOpen} onOpenChange={setFocusOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-lg" />
          <DialogPrimitive.Content className="ds-glass fixed left-1/2 top-1/2 z-[71] flex w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-6 rounded-3xl p-6 sm:p-8 shadow-2xl focus:outline-none">
            <div className="flex w-full items-center justify-between gap-2">
              <div className="flex items-center gap-1 rounded-xl bg-[var(--bg-secondary)]/80 p-1">
                <button
                  type="button"
                  onClick={() => switchMode('focus')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                    timer.mode === 'focus'
                      ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {isAr ? 'تركيز' : 'Focus'}
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('break')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                    timer.mode === 'break'
                      ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {isAr ? 'استراحة' : 'Break'}
                </button>
              </div>
              <DialogPrimitive.Close
                aria-label={isAr ? 'إغلاق وضع التركيز' : 'Exit focus mode'}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-default)] text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </DialogPrimitive.Close>
            </div>

            <div className="sr-only">
              <DialogPrimitive.Title>
                {isAr ? 'وضع التركيز بومودورو' : 'Pomodoro Focus Mode'}
              </DialogPrimitive.Title>
              <DialogPrimitive.Description>
                {isAr
                  ? 'مؤقت تركيز عميق مع أصوات محيطية مدمجة'
                  : 'Deep focus timer with built-in ambient soundscapes'}
              </DialogPrimitive.Description>
            </div>

            {/* Focus Task Note */}
            <input
              type="text"
              value={focusTask}
              onChange={(e) => setFocusTask(e.target.value)}
              placeholder={
                isAr ? 'على ماذا تركز الآن؟ (اختياري)' : 'What are you focusing on? (optional)'
              }
              className="w-full max-w-sm rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 px-4 py-2 text-center text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />

            {awTodaySeconds !== null && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 px-3 py-1 text-[11px] text-[var(--text-secondary)]">
                <Activity className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                <span>
                  {isAr
                    ? `نشاط ActivityWatch اليوم: ${formatDurationShort(awTodaySeconds, true)}`
                    : `ActivityWatch today: ${formatDurationShort(awTodaySeconds, false)}`}
                </span>
              </div>
            )}

            {/* Large Circular Progress Ring */}
            <div className="relative flex h-56 w-56 items-center justify-center">
              <svg className="h-56 w-56 -rotate-90" viewBox="0 0 220 220">
                <circle
                  cx="110"
                  cy="110"
                  r={radius}
                  fill="none"
                  stroke="var(--border-default)"
                  strokeWidth="8"
                  opacity="0.35"
                />
                <circle
                  cx="110"
                  cy="110"
                  r={radius}
                  fill="none"
                  stroke="var(--accent-primary)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-[stroke-dashoffset] duration-300"
                />
              </svg>
              <div className="absolute flex flex-col items-center gap-1">
                <span
                  dir="ltr"
                  className="font-mono text-5xl font-bold text-[var(--text-primary)] tabular-nums"
                >
                  {timeFormatted}
                </span>
                <span className="text-xs text-[var(--text-muted)]">
                  {isAr
                    ? `${timer.sessions} جلسات مكتملة`
                    : `${timer.sessions} sessions completed`}
                </span>
              </div>
            </div>

            {/* Large Playback Controls */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={toggleRunning}
                className="inline-flex h-12 items-center gap-2 rounded-2xl bg-[var(--accent-primary)] px-7 text-sm font-semibold text-white shadow-lg shadow-[var(--accent-primary)]/25 hover:opacity-95 cursor-pointer"
              >
                {timer.running ? (
                  <>
                    <Pause className="h-4 w-4 fill-current" />
                    {isAr ? 'إيقاف مؤقت' : 'Pause'}
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" />
                    {isAr ? 'ابدأ التركيز' : 'Start Focus'}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => switchMode(timer.mode)}
                aria-label="Reset focus timer"
                className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            {/* Built-in Ambient Soundscape Bar */}
            <div className="w-full space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/55 p-3.5">
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span className="flex items-center gap-1.5 font-medium">
                  <Volume2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                  {isAr ? 'أصوات التركيز المحيطية (دون إنترنت)' : 'Ambient Soundscapes (Offline)'}
                </span>
                {ambient.sound !== 'off' && (
                  <span className="font-mono text-[11px]">{Math.round(ambient.volume * 100)}%</span>
                )}
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {AMBIENT_OPTIONS.map((opt) => {
                  const active = ambient.sound === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => startAmbient(opt.id, ambient.volume)}
                      className={`flex flex-col items-center gap-1 rounded-xl border py-2 text-[11px] font-medium cursor-pointer transition-all ${
                        active
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/16 text-[var(--accent-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-card)]/60 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <AmbientIcon id={opt.id} className="h-4 w-4" />
                      <span>{isAr ? opt.labelAr : opt.labelEn}</span>
                    </button>
                  );
                })}
              </div>
              {ambient.sound !== 'off' && (
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.05}
                  value={ambient.volume}
                  onChange={(e) => setAmbientVolume(Number(e.target.value))}
                  className="w-full accent-[var(--accent-primary)]"
                />
              )}
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
};

export const PomodoroSettingsPanel: React.FC<WidgetSettingsProps<PomodoroSettings>> = ({
  settings,
  onChange,
}) => {
  const isAr = (useAppStore((s) => s.preferences.language ?? 'en')) === 'ar';
  return (
    <div className="space-y-3 text-sm">
      <label className="block">
        <span className="text-xs text-[var(--text-secondary)]">
          {isAr ? 'مدة التركيز (بالدقائق)' : 'Focus duration (minutes)'}
        </span>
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
        <span className="text-xs text-[var(--text-secondary)]">
          {isAr ? 'مدة الاستراحة (بالدقائق)' : 'Break duration (minutes)'}
        </span>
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
};
