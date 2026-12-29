import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  QURAN_MODE_LIMITS,
  QURAN_RECITERS,
  buildSurahAudioUrl,
  clampQuranNumber,
  fetchQuranAyahQueue,
  fetchSurahList,
  formatAudioTime,
  getReciterById,
  type AyahAudioItem,
  type SurahMeta,
} from '@/src/lib/quranAudio';
import { useAppStore } from '@/src/stores/appStore';
import type { QuranPlayMode, WidgetProps } from '@/src/types';

interface QuranWidgetSettings extends Record<string, unknown> {
  mode?: QuranPlayMode;
  number?: number;
  reciterId?: string;
}

export const QuranPlayerWidget: React.FC<WidgetProps<QuranWidgetSettings>> = ({
  settings,
  onUpdateSettings,
}) => {
  const preferences = useAppStore((s) => s.preferences);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const isAr = (preferences.language ?? 'en') === 'ar';

  const mode: QuranPlayMode = settings.mode ?? preferences.quranMode ?? 'surah';
  const rawNumber = Number(settings.number ?? preferences.quranNumber ?? 1);
  const activeNumber = clampQuranNumber(mode, rawNumber);
  const reciterId = settings.reciterId ?? preferences.quranReciter ?? 'ar.alafasy';
  const reciter = useMemo(() => getReciterById(reciterId), [reciterId]);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [surahs, setSurahs] = useState<SurahMeta[]>([]);
  const [ayahQueue, setAyahQueue] = useState<AyahAudioItem[]>([]);
  const [ayahIndex, setAyahIndex] = useState(0);
  const [loadingQueue, setLoadingQueue] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [autoPlayNext, setAutoPlayNext] = useState(false);

  // Load 114 Surah metadata once
  useEffect(() => {
    let active = true;
    void fetchSurahList()
      .then((list) => {
        if (active) setSurahs(list);
      })
      .catch(() => {
        // Surah selector still works with numeric labels if offline
      });
    return () => {
      active = false;
    };
  }, []);

  // Load ayah queue when mode is Page or Juz
  useEffect(() => {
    if (mode === 'surah') {
      setAyahQueue([]);
      setAyahIndex(0);
      setError(null);
      return;
    }
    let active = true;
    setLoadingQueue(true);
    setError(null);
    setAyahIndex(0);
    void fetchQuranAyahQueue(mode, activeNumber, reciter.id)
      .then((items) => {
        if (!active) return;
        setAyahQueue(items);
        setLoadingQueue(false);
      })
      .catch((err) => {
        if (!active) return;
        setAyahQueue([]);
        setLoadingQueue(false);
        setError(
          err instanceof Error
            ? err.message
            : isAr
              ? 'تعذر تحميل التلاوة'
              : 'Unable to load recitation',
        );
      });
    return () => {
      active = false;
    };
  }, [mode, activeNumber, reciter.id, isAr]);

  const currentAudioUrl = useMemo(() => {
    if (mode === 'surah') {
      return buildSurahAudioUrl(reciter.id, activeNumber);
    }
    return ayahQueue[ayahIndex]?.audio ?? '';
  }, [mode, reciter.id, activeNumber, ayahQueue, ayahIndex]);

  const activeAyah = mode === 'surah' ? null : ayahQueue[ayahIndex] ?? null;
  const activeSurahMeta = useMemo(
    () => (mode === 'surah' ? surahs.find((s) => s.number === activeNumber) ?? null : null),
    [mode, surahs, activeNumber],
  );

  // Sync volume & mute to audio element
  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.volume = muted ? 0 : volume;
  }, [volume, muted]);

  // Reload audio source when URL changes
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    setCurrentTime(0);
    setDuration(0);
    if (!currentAudioUrl) {
      el.pause();
      setIsPlaying(false);
      return;
    }
    el.src = currentAudioUrl;
    el.load();
    if (autoPlayNext) {
      setAutoPlayNext(false);
      void el.play().then(
        () => setIsPlaying(true),
        () => setIsPlaying(false),
      );
    } else {
      setIsPlaying(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentAudioUrl]);

  const persistSelection = (nextMode: QuranPlayMode, nextNumber: number, nextReciterId: string) => {
    const clamped = clampQuranNumber(nextMode, nextNumber);
    onUpdateSettings({ mode: nextMode, number: clamped, reciterId: nextReciterId });
    void updatePreferences({
      quranMode: nextMode,
      quranNumber: clamped,
      quranReciter: nextReciterId,
    });
  };

  const handleTogglePlay = async () => {
    const el = audioRef.current;
    if (!el || !currentAudioUrl) return;
    setError(null);
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
      return;
    }
    try {
      await el.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
      setError(
        isAr
          ? 'تعذر تشغيل الملف الصوتي. تحقق من الاتصال أو جرب قارئاً آخر.'
          : 'Unable to play audio. Check connection or try another reciter.',
      );
    }
  };

  const handleStep = (delta: -1 | 1) => {
    if (mode !== 'surah' && ayahQueue.length > 0) {
      const nextIdx = ayahIndex + delta;
      if (nextIdx >= 0 && nextIdx < ayahQueue.length) {
        setAutoPlayNext(isPlaying);
        setAyahIndex(nextIdx);
        return;
      }
    }
    const max = QURAN_MODE_LIMITS[mode];
    const nextNum = activeNumber + delta;
    if (nextNum >= 1 && nextNum <= max) {
      setAutoPlayNext(isPlaying);
      persistSelection(mode, nextNum, reciter.id);
    }
  };

  const handleEnded = () => {
    if (mode !== 'surah' && ayahIndex + 1 < ayahQueue.length) {
      setAutoPlayNext(true);
      setAyahIndex((prev) => prev + 1);
      return;
    }
    const max = QURAN_MODE_LIMITS[mode];
    if (activeNumber < max) {
      setAutoPlayNext(true);
      persistSelection(mode, activeNumber + 1, reciter.id);
    } else {
      setIsPlaying(false);
    }
  };

  const titleLabel =
    mode === 'surah'
      ? activeSurahMeta
        ? isAr
          ? `${activeSurahMeta.number}. ${activeSurahMeta.name}`
          : `${activeSurahMeta.number}. ${activeSurahMeta.englishName}`
        : isAr
          ? `سورة رقم ${activeNumber}`
          : `Surah ${activeNumber}`
      : mode === 'page'
        ? isAr
          ? `الصفحة ${activeNumber} من 604`
          : `Page ${activeNumber} of 604`
        : isAr
          ? `الجزء ${activeNumber} من 30`
          : `Juz ${activeNumber} of 30`;

  return (
    <div className="flex h-full flex-col gap-3">
      <audio
        ref={audioRef}
        preload="none"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onEnded={handleEnded}
        onError={() => {
          setIsPlaying(false);
          setError(
            isAr
              ? 'تعذر تحميل الصوت من المصدر. جرب قارئاً آخر.'
              : 'Could not load audio stream. Try another reciter.',
          );
        }}
      />

      {/* Mode Switcher: Surah / Page / Juz */}
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 p-1 text-xs">
        {(
          [
            { id: 'surah', labelAr: 'سورة', labelEn: 'Surah' },
            { id: 'page', labelAr: 'صفحة', labelEn: 'Page' },
            { id: 'juz', labelAr: 'جزء', labelEn: 'Juz' },
          ] as const
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => persistSelection(m.id, 1, reciter.id)}
            className={`rounded-lg py-1 font-medium cursor-pointer transition-colors ${
              mode === m.id
                ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {isAr ? m.labelAr : m.labelEn}
          </button>
        ))}
      </div>

      {/* Selector & Reciter */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {mode === 'surah' ? (
          <select
            aria-label={isAr ? 'اختر السورة' : 'Select Surah'}
            value={activeNumber}
            onChange={(e) => persistSelection('surah', Number(e.target.value), reciter.id)}
            className="h-8 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs text-[var(--text-primary)]"
          >
            {surahs.length > 0
              ? surahs.map((s) => (
                  <option key={s.number} value={s.number}>
                    {isAr ? `${s.number}. ${s.name}` : `${s.number}. ${s.englishName}`}
                  </option>
                ))
              : Array.from({ length: 114 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {isAr ? `سورة ${n}` : `Surah ${n}`}
                  </option>
                ))}
          </select>
        ) : (
          <div className="flex items-center gap-1.5">
            <span className="shrink-0 text-[11px] text-[var(--text-muted)]">
              {mode === 'page' ? (isAr ? 'صفحة' : 'Page') : isAr ? 'جزء' : 'Juz'}
            </span>
            <input
              type="number"
              min={1}
              max={QURAN_MODE_LIMITS[mode]}
              value={activeNumber}
              onChange={(e) => persistSelection(mode, Number(e.target.value), reciter.id)}
              className="h-8 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 font-mono text-xs text-[var(--text-primary)] tabular-nums"
            />
            <span className="shrink-0 font-mono text-[10px] text-[var(--text-muted)]">
              /{QURAN_MODE_LIMITS[mode]}
            </span>
          </div>
        )}

        <select
          aria-label={isAr ? 'اختر القارئ' : 'Select reciter'}
          value={reciter.id}
          onChange={(e) => persistSelection(mode, activeNumber, e.target.value)}
          className="h-8 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs text-[var(--text-primary)]"
        >
          {QURAN_RECITERS.map((r) => (
            <option key={r.id} value={r.id}>
              {isAr ? r.nameAr : r.nameEn}
            </option>
          ))}
        </select>
      </div>

      {/* Now Playing Card */}
      <div className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/55 p-3 flex flex-col justify-between gap-2.5">
        <div className="space-y-1 text-center">
          <p className="font-display text-sm font-bold text-[var(--text-primary)]">{titleLabel}</p>
          <p className="text-[11px] text-[var(--text-secondary)]">
            {isAr ? reciter.nameAr : reciter.nameEn}
          </p>
          {activeAyah && (
            <p
              dir="rtl"
              className="mt-2 line-clamp-2 rounded-lg bg-[var(--bg-card)]/60 px-2.5 py-1.5 text-xs leading-relaxed text-[var(--text-primary)]"
            >
              {activeAyah.text}
              <span className="ms-1 text-[10px] text-[var(--accent-primary)]">
                ({activeAyah.surah.name} · {activeAyah.numberInSurah})
              </span>
            </p>
          )}
        </div>

        {/* Scrubber */}
        <div className="space-y-1">
          <input
            type="range"
            min={0}
            max={duration || 100}
            step={0.5}
            value={Math.min(currentTime, duration || 100)}
            disabled={!duration}
            onChange={(e) => {
              const next = Number(e.target.value);
              if (audioRef.current) {
                audioRef.current.currentTime = next;
                setCurrentTime(next);
              }
            }}
            className="w-full accent-[var(--accent-primary)]"
          />
          <div className="flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)] tabular-nums" dir="ltr">
            <span>{formatAudioTime(currentTime)}</span>
            {mode !== 'surah' && ayahQueue.length > 0 && (
              <span>
                {ayahIndex + 1}/{ayahQueue.length}
              </span>
            )}
            <span>{formatAudioTime(duration)}</span>
          </div>
        </div>

        {/* Playback Controls */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Unmute' : 'Mute'}
              className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {muted || volume === 0 ? (
                <VolumeX className="h-3.5 w-3.5" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => {
                setMuted(false);
                setVolume(Number(e.target.value));
              }}
              aria-label={isAr ? 'مستوى الصوت' : 'Volume'}
              className="w-16 accent-[var(--accent-primary)]"
            />
          </div>

          <div className="flex items-center gap-1.5" dir="ltr">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              disabled={mode === 'surah' ? activeNumber <= 1 : activeNumber <= 1 && ayahIndex <= 0}
              aria-label={isAr ? 'السابق' : 'Previous'}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => void handleTogglePlay()}
              disabled={loadingQueue || !currentAudioUrl}
              aria-label={isPlaying ? (isAr ? 'إيقاف مؤقت' : 'Pause') : isAr ? 'تشغيل' : 'Play'}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white shadow-md hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {loadingQueue ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="h-4 w-4 fill-current ms-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleStep(1)}
              disabled={
                mode === 'surah'
                  ? activeNumber >= QURAN_MODE_LIMITS.surah
                  : activeNumber >= QURAN_MODE_LIMITS[mode] && ayahIndex >= ayahQueue.length - 1
              }
              aria-label={isAr ? 'التالي' : 'Next'}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <span className="hidden sm:inline text-[9px] text-[var(--text-muted)]">
            AlQuran Cloud
          </span>
        </div>
      </div>

      {error && <p className="text-[11px] text-[var(--status-error)]">{error}</p>}
    </div>
  );
};
