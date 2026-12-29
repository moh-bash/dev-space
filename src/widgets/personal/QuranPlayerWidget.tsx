import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Loader2,
  Maximize2,
  Pause,
  Play,
  Repeat,
  Volume2,
  VolumeX,
  X,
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

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5] as const;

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

  // Dual audio decks for zero-gap (gapless) ayah-to-ayah playback
  const deckARef = useRef<HTMLAudioElement | null>(null);
  const deckBRef = useRef<HTMLAudioElement | null>(null);
  const [activeDeck, setActiveDeck] = useState<0 | 1>(0);
  const activeDeckRef = useRef<0 | 1>(0);
  activeDeckRef.current = activeDeck;

  // Lightweight background cache warmer for upcoming ayahs (N+2, N+3)
  const prefetchedUrlsRef = useRef<Set<string>>(new Set());
  const nextQueueCacheRef = useRef<{ key: string; items: AyahAudioItem[] } | null>(null);

  const [surahs, setSurahs] = useState<SurahMeta[]>([]);
  const [ayahQueue, setAyahQueue] = useState<AyahAudioItem[]>([]);
  const [ayahIndex, setAyahIndex] = useState(0);
  const [loadingQueue, setLoadingQueue] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [nextReady, setNextReady] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [repeat, setRepeat] = useState(false);
  const [focusOpen, setFocusOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pendingAutoPlayRef = useRef(false);
  const swappedSeamlessRef = useRef(false);

  const getDeck = (deckIndex: 0 | 1) => (deckIndex === 0 ? deckARef.current : deckBRef.current);

  const warmUrl = useCallback((url: string) => {
    if (!url || prefetchedUrlsRef.current.has(url)) return;
    prefetchedUrlsRef.current.add(url);
    try {
      const preloadAudio = new Audio();
      preloadAudio.preload = 'auto';
      preloadAudio.src = url;
      preloadAudio.load();
    } catch {
      // ignore in restricted environments
    }
  }, []);

  // Load 114 Surah metadata once
  useEffect(() => {
    let active = true;
    void fetchSurahList()
      .then((list) => {
        if (active) setSurahs(list);
      })
      .catch(() => {
        // fallback numeric options remain usable offline
      });
    return () => {
      active = false;
    };
  }, []);

  // Load ayah queue when mode is Page or Juz (reusing prefetched next-page queue when available!)
  useEffect(() => {
    if (mode === 'surah') {
      setAyahQueue([]);
      setAyahIndex(0);
      setNextReady(false);
      setError(null);
      return;
    }

    const cacheKey = `${mode}:${activeNumber}:${reciter.id}`;
    if (nextQueueCacheRef.current?.key === cacheKey) {
      setAyahQueue(nextQueueCacheRef.current.items);
      nextQueueCacheRef.current = null;
      setAyahIndex(0);
      setLoadingQueue(false);
      setError(null);
      return;
    }

    let active = true;
    setLoadingQueue(true);
    setError(null);
    setAyahIndex(0);
    setNextReady(false);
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

  const nextAudioUrl = useMemo(() => {
    if (mode === 'surah') {
      return activeNumber < QURAN_MODE_LIMITS.surah
        ? buildSurahAudioUrl(reciter.id, activeNumber + 1)
        : '';
    }
    if (ayahIndex + 1 < ayahQueue.length) {
      return ayahQueue[ayahIndex + 1]?.audio ?? '';
    }
    return '';
  }, [mode, reciter.id, activeNumber, ayahQueue, ayahIndex]);

  const activeAyah = mode === 'surah' ? null : ayahQueue[ayahIndex] ?? null;
  const activeSurahMeta = useMemo(
    () => (mode === 'surah' ? surahs.find((s) => s.number === activeNumber) ?? null : null),
    [mode, surahs, activeNumber],
  );

  // Sync volume, mute, and playback speed to BOTH decks
  useEffect(() => {
    const vol = muted ? 0 : volume;
    for (const el of [deckARef.current, deckBRef.current]) {
      if (!el) continue;
      el.volume = vol;
      el.playbackRate = speed;
    }
  }, [volume, muted, speed]);

  // Load current track into active deck (skipped when we already seamlessly swapped to a preloaded deck!)
  useEffect(() => {
    const el = getDeck(activeDeckRef.current);
    const other = getDeck(activeDeckRef.current === 0 ? 1 : 0);
    if (!el) return;

    if (swappedSeamlessRef.current) {
      swappedSeamlessRef.current = false;
      return;
    }

    setCurrentTime(0);
    setDuration(0);
    if (other) {
      other.pause();
    }

    if (!currentAudioUrl) {
      el.pause();
      setIsPlaying(false);
      return;
    }

    if (el.src !== currentAudioUrl) {
      el.src = currentAudioUrl;
      el.preload = 'auto';
      el.load();
    }
    el.volume = muted ? 0 : volume;
    el.playbackRate = speed;

    if (pendingAutoPlayRef.current) {
      pendingAutoPlayRef.current = false;
      void el.play().then(
        () => setIsPlaying(true),
        () => setIsPlaying(false),
      );
    } else {
      setIsPlaying(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentAudioUrl]);

  // Preload NEXT ayah/surah onto the standby deck immediately so transition is gapless!
  useEffect(() => {
    const standbyIndex: 0 | 1 = activeDeck === 0 ? 1 : 0;
    const standby = getDeck(standbyIndex);
    setNextReady(false);

    if (standby && nextAudioUrl) {
      if (standby.src !== nextAudioUrl) {
        standby.src = nextAudioUrl;
        standby.preload = 'auto';
        standby.load();
      } else if (standby.readyState >= 3) {
        setNextReady(true);
      }
    }

    // Look ahead and warm N+2 and N+3 in background cache for continuous playback
    if (mode !== 'surah' && ayahQueue.length > 0) {
      const ahead2 = ayahQueue[ayahIndex + 2]?.audio;
      const ahead3 = ayahQueue[ayahIndex + 3]?.audio;
      if (ahead2) warmUrl(ahead2);
      if (ahead3) warmUrl(ahead3);

      // When nearing the end of the current page/juz, prefetch the next page/juz queue!
      if (
        ayahIndex >= Math.max(0, ayahQueue.length - 3) &&
        activeNumber < QURAN_MODE_LIMITS[mode]
      ) {
        const nextNum = activeNumber + 1;
        const nextKey = `${mode}:${nextNum}:${reciter.id}`;
        if (nextQueueCacheRef.current?.key !== nextKey) {
          void fetchQuranAyahQueue(mode, nextNum, reciter.id)
            .then((items) => {
              nextQueueCacheRef.current = { key: nextKey, items };
              if (items[0]?.audio) warmUrl(items[0].audio);
              if (items[1]?.audio) warmUrl(items[1].audio);
            })
            .catch(() => {
              // ignore speculative prefetch errors
            });
        }
      }
    }
  }, [activeDeck, nextAudioUrl, mode, ayahQueue, ayahIndex, activeNumber, reciter.id, warmUrl]);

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
    const el = getDeck(activeDeckRef.current);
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

  const advanceGapless = (delta: -1 | 1, fromAutoEnd = false) => {
    // Repeat current ayah/surah if repeat is enabled on auto-end
    if (fromAutoEnd && repeat) {
      const el = getDeck(activeDeckRef.current);
      if (el) {
        el.currentTime = 0;
        void el.play().then(
          () => setIsPlaying(true),
          () => setIsPlaying(false),
        );
      }
      return;
    }

    const shouldPlay = fromAutoEnd || isPlaying;

    // Seamless dual-deck swap when moving forward (+1) to a preloaded ayah or surah!
    if (delta === 1 && nextAudioUrl) {
      const currentEl = getDeck(activeDeckRef.current);
      const standbyIndex: 0 | 1 = activeDeckRef.current === 0 ? 1 : 0;
      const standbyEl = getDeck(standbyIndex);

      if (standbyEl && standbyEl.src === nextAudioUrl) {
        if (currentEl) {
          currentEl.pause();
          currentEl.currentTime = 0;
        }
        standbyEl.volume = muted ? 0 : volume;
        standbyEl.playbackRate = speed;
        standbyEl.currentTime = 0;
        swappedSeamlessRef.current = true;
        setActiveDeck(standbyIndex);
        setCurrentTime(0);
        setDuration(Number.isFinite(standbyEl.duration) ? standbyEl.duration : 0);

        if (mode !== 'surah') {
          setAyahIndex((prev) => prev + 1);
        } else {
          persistSelection('surah', activeNumber + 1, reciter.id);
        }

        if (shouldPlay) {
          void standbyEl.play().then(
            () => setIsPlaying(true),
            () => setIsPlaying(false),
          );
        }
        return;
      }
    }

    // Standard step fallback (e.g. previous ayah, end of page/juz)
    if (mode !== 'surah' && ayahQueue.length > 0) {
      const nextIdx = ayahIndex + delta;
      if (nextIdx >= 0 && nextIdx < ayahQueue.length) {
        pendingAutoPlayRef.current = shouldPlay;
        setAyahIndex(nextIdx);
        return;
      }
    }

    const max = QURAN_MODE_LIMITS[mode];
    const nextNum = activeNumber + delta;
    if (nextNum >= 1 && nextNum <= max) {
      pendingAutoPlayRef.current = shouldPlay;
      persistSelection(mode, nextNum, reciter.id);
    } else if (fromAutoEnd) {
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

  const cycleSpeed = () => {
    const idx = SPEED_OPTIONS.indexOf(speed as (typeof SPEED_OPTIONS)[number]);
    setSpeed(SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length]);
  };

  const handleSeek = (next: number) => {
    const el = getDeck(activeDeckRef.current);
    if (el) {
      el.currentTime = next;
      setCurrentTime(next);
    }
  };

  const makeDeckHandlers = (deckIndex: 0 | 1) => ({
    onTimeUpdate: (e: React.SyntheticEvent<HTMLAudioElement>) => {
      if (activeDeckRef.current === deckIndex) {
        setCurrentTime(e.currentTarget.currentTime);
      }
    },
    onLoadedMetadata: (e: React.SyntheticEvent<HTMLAudioElement>) => {
      if (activeDeckRef.current === deckIndex) {
        setDuration(e.currentTarget.duration || 0);
      }
    },
    onCanPlayThrough: () => {
      if (activeDeckRef.current !== deckIndex) {
        setNextReady(true);
      }
    },
    onEnded: () => {
      if (activeDeckRef.current === deckIndex) {
        advanceGapless(1, true);
      }
    },
    onError: () => {
      if (activeDeckRef.current === deckIndex) {
        setIsPlaying(false);
        setError(
          isAr
            ? 'تعذر تحميل الصوت من المصدر. جرب قارئاً آخر.'
            : 'Could not load audio stream. Try another reciter.',
        );
      }
    },
  });

  const canPrev = mode === 'surah' ? activeNumber > 1 : activeNumber > 1 || ayahIndex > 0;
  const canNext =
    mode === 'surah'
      ? activeNumber < QURAN_MODE_LIMITS.surah
      : activeNumber < QURAN_MODE_LIMITS[mode] || ayahIndex < ayahQueue.length - 1;

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="flex h-full flex-col gap-3">
      {/* Hidden Dual Audio Decks for True Gapless Playback */}
      <audio ref={deckARef} preload="auto" {...makeDeckHandlers(0)} />
      <audio ref={deckBRef} preload="auto" {...makeDeckHandlers(1)} />

      {/* Top Row: Mode Switcher + Focus Listening Button */}
      <div className="flex items-center gap-2">
        <div className="grid flex-1 grid-cols-3 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/75 p-1 text-xs">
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

        <button
          type="button"
          onClick={() => setFocusOpen(true)}
          title={isAr ? 'وضع التركيز للاستماع' : 'Focus Listening Mode'}
          aria-label={isAr ? 'فتح وضع التركيز للاستماع' : 'Open focus listening mode'}
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border border-[var(--accent-primary)]/35 bg-[var(--accent-primary)]/12 px-2.5 text-[11px] font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/22 cursor-pointer transition-colors"
        >
          <Maximize2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{isAr ? 'تركيز' : 'Focus'}</span>
        </button>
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

      {/* Now Playing Sanctuary Card */}
      <div className="relative flex flex-1 flex-col justify-between gap-3 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-gradient-to-br from-[var(--accent-primary)]/12 via-[var(--bg-secondary)]/70 to-[var(--accent-secondary)]/10 p-3.5">
        <div className="space-y-1 text-center">
          <div className="flex items-center justify-center gap-1.5 text-[10px] font-medium text-[var(--accent-primary)]">
            <Headphones className="h-3 w-3" />
            <span>{isAr ? reciter.nameAr : reciter.nameEn}</span>
          </div>
          <p className="font-display text-sm sm:text-base font-bold text-[var(--text-primary)]">
            {titleLabel}
          </p>

          {activeAyah && (
            <p
              dir="rtl"
              className="mt-2 line-clamp-2 rounded-xl border border-[var(--border-subtle)]/70 bg-[var(--bg-card)]/65 px-3 py-2 text-sm leading-relaxed text-[var(--text-primary)]"
            >
              {activeAyah.text}
              <span className="ms-1.5 text-[10px] font-medium text-[var(--accent-primary)]">
                ﴿{activeAyah.numberInSurah}﴾
              </span>
            </p>
          )}
        </div>

        {/* Scrubber + Gapless Preload Status */}
        <div className="space-y-1.5">
          <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-default)]/55">
            <div
              className="h-full rounded-full bg-[var(--accent-primary)] transition-[width] duration-150"
              style={{ width: `${progressPct}%` }}
            />
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.5}
              value={Math.min(currentTime, duration || 100)}
              disabled={!duration}
              aria-label={isAr ? 'شريط التقدم' : 'Audio progress'}
              onChange={(e) => handleSeek(Number(e.target.value))}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </div>
          <div
            className="flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)] tabular-nums"
            dir="ltr"
          >
            <span>{formatAudioTime(currentTime)}</span>
            <span className="flex items-center gap-1 text-[10px] font-sans">
              {mode !== 'surah' && ayahQueue.length > 0 && (
                <span className="font-mono">
                  {ayahIndex + 1}/{ayahQueue.length}
                </span>
              )}
              {nextReady && (
                <span
                  title={isAr ? 'المقطع التالي محمّل مسبقاً لتشغيل بلا تقطيع' : 'Next track preloaded for gapless playback'}
                  className="inline-flex items-center gap-0.5 text-[var(--status-success)]"
                >
                  <CheckCircle2 className="h-2.5 w-2.5" />
                  <span className="hidden sm:inline">{isAr ? 'التالي جاهز' : 'Ready'}</span>
                </span>
              )}
            </span>
            <span>{formatAudioTime(duration)}</span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Unmute' : 'Mute'}
              className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-card)]/70 hover:text-[var(--text-primary)] cursor-pointer"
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
              className="w-14 accent-[var(--accent-primary)]"
            />
          </div>

          <div className="flex items-center gap-1.5" dir="ltr">
            <button
              type="button"
              onClick={() => advanceGapless(-1)}
              disabled={!canPrev}
              aria-label={isAr ? 'السابق' : 'Previous'}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => void handleTogglePlay()}
              disabled={loadingQueue || !currentAudioUrl}
              aria-label={isPlaying ? (isAr ? 'إيقاف مؤقت' : 'Pause') : isAr ? 'تشغيل' : 'Play'}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white shadow-lg shadow-[var(--accent-primary)]/25 hover:opacity-95 disabled:opacity-50 cursor-pointer transition-transform active:scale-95"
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
              onClick={() => advanceGapless(1)}
              disabled={!canNext}
              aria-label={isAr ? 'التالي' : 'Next'}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={cycleSpeed}
              title={isAr ? 'سرعة التلاوة' : 'Playback speed'}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]/60 px-1.5 py-1 font-mono text-[10px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {speed}×
            </button>
            <button
              type="button"
              onClick={() => setRepeat((r) => !r)}
              title={isAr ? 'تكرار المقطع' : 'Repeat track'}
              aria-pressed={repeat}
              className={`rounded-lg p-1.5 cursor-pointer transition-colors ${
                repeat
                  ? 'bg-[var(--accent-primary)]/18 text-[var(--accent-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Repeat className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {error && <p className="text-[11px] text-[var(--status-error)]">{error}</p>}

      {/* Centered Professional Focus Listening Sanctuary Modal */}
      <DialogPrimitive.Root open={focusOpen} onOpenChange={setFocusOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-md" />
          <DialogPrimitive.Content className="ds-glass fixed left-1/2 top-1/2 z-[71] flex w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col gap-6 rounded-3xl p-6 sm:p-8 shadow-2xl focus:outline-none">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-primary)]/18 text-[var(--accent-primary)]">
                  <Headphones className="h-5 w-5" />
                </div>
                <div>
                  <DialogPrimitive.Title className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)]">
                    {titleLabel}
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Description className="text-xs text-[var(--text-secondary)]">
                    {isAr ? reciter.nameAr : reciter.nameEn}
                    {nextReady && (
                      <span className="ms-2 inline-flex items-center gap-1 text-[var(--status-success)]">
                        · {isAr ? 'الآية التالية جاهزة للتشغيل المتواصل' : 'Next ayah buffered (gapless)'}
                      </span>
                    )}
                  </DialogPrimitive.Description>
                </div>
              </div>
              <DialogPrimitive.Close
                aria-label={isAr ? 'إغلاق وضع التركيز' : 'Close focus mode'}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-default)] text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </DialogPrimitive.Close>
            </div>

            {/* Large Readable Ayah / Surah Display */}
            <div className="flex min-h-[160px] flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-gradient-to-br from-[var(--accent-primary)]/10 via-[var(--bg-secondary)]/65 to-[var(--accent-secondary)]/10 px-6 py-8 text-center">
              {activeAyah ? (
                <>
                  <p
                    dir="rtl"
                    className="font-display text-xl sm:text-2xl font-medium leading-[2] text-[var(--text-primary)]"
                  >
                    {activeAyah.text}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-primary)]/15 px-3 py-1 text-xs font-medium text-[var(--accent-primary)]">
                    {activeAyah.surah.name} · {isAr ? `آية ${activeAyah.numberInSurah}` : `Ayah ${activeAyah.numberInSurah}`}
                  </span>
                </>
              ) : (
                <div className="space-y-2">
                  <p className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
                    {activeSurahMeta?.name ?? titleLabel}
                  </p>
                  {activeSurahMeta && (
                    <p className="text-xs text-[var(--text-secondary)]">
                      {isAr
                        ? `${activeSurahMeta.numberOfAyahs} آية · ${activeSurahMeta.revelationType === 'Meccan' ? 'مكية' : 'مدنية'}`
                        : `${activeSurahMeta.englishNameTranslation} · ${activeSurahMeta.numberOfAyahs} ayahs`}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Scrubber */}
            <div className="space-y-2">
              <div className="relative h-2 w-full overflow-hidden rounded-full bg-[var(--border-default)]/55">
                <div
                  className="h-full rounded-full bg-[var(--accent-primary)] transition-[width] duration-150"
                  style={{ width: `${progressPct}%` }}
                />
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  step={0.5}
                  value={Math.min(currentTime, duration || 100)}
                  disabled={!duration}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </div>
              <div className="flex items-center justify-between font-mono text-xs text-[var(--text-muted)] tabular-nums" dir="ltr">
                <span>{formatAudioTime(currentTime)}</span>
                {mode !== 'surah' && ayahQueue.length > 0 && (
                  <span>
                    {ayahIndex + 1} / {ayahQueue.length}
                  </span>
                )}
                <span>{formatAudioTime(duration)}</span>
              </div>
            </div>

            {/* Centered Large Controls */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  className="rounded-lg p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {muted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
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
                  className="w-24 accent-[var(--accent-primary)]"
                />
              </div>

              <div className="flex items-center gap-3" dir="ltr">
                <button
                  type="button"
                  onClick={() => advanceGapless(-1)}
                  disabled={!canPrev}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleTogglePlay()}
                  disabled={loadingQueue || !currentAudioUrl}
                  className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white shadow-xl shadow-[var(--accent-primary)]/30 hover:opacity-95 cursor-pointer"
                >
                  {loadingQueue ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="h-6 w-6 fill-current" />
                  ) : (
                    <Play className="h-6 w-6 fill-current ms-0.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => advanceGapless(1)}
                  disabled={!canNext}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={cycleSpeed}
                  className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-2.5 py-1.5 font-mono text-xs font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  {speed}×
                </button>
                <button
                  type="button"
                  onClick={() => setRepeat((r) => !r)}
                  className={`rounded-xl border px-2.5 py-1.5 cursor-pointer ${
                    repeat
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/18 text-[var(--accent-primary)]'
                      : 'border-[var(--border-default)] text-[var(--text-muted)]'
                  }`}
                >
                  <Repeat className="h-4 w-4" />
                </button>
              </div>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
};
