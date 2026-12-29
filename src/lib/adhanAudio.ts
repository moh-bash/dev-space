import { adhanAudioRepo } from '@/src/database/repositories';
import type { AdhanVoiceId, AppLanguage, StoredAudioRecord } from '@/src/types';

export interface AdhanVoiceOption {
  id: AdhanVoiceId;
  labelEn: string;
  labelAr: string;
  url?: string;
  /** Optional backup real Adhan MP3 (never a chime) */
  fallbackUrl?: string;
  /** True when the remote server allows CORS so we can download & persist locally in IndexedDB */
  supportsOfflineSave?: boolean;
}

export const ADHAN_VOICES: AdhanVoiceOption[] = [
  {
    id: 'makkah',
    labelEn: 'Makkah — Masjid al-Haram',
    labelAr: 'أذان الحرم المكي — مكة المكرمة',
    url: 'https://archive.org/download/full-madinah.mp3/full-makkah.mp3.mp3',
    fallbackUrl: 'https://archive.org/download/full-madinah.mp3/call-makkah.mp3.mp3',
    supportsOfflineSave: true,
  },
  {
    id: 'madinah',
    labelEn: 'Madinah — Masjid an-Nabawi',
    labelAr: 'أذان المسجد النبوي — المدينة المنورة',
    url: 'https://archive.org/download/full-madinah.mp3/full-madinah.mp3.mp3',
    fallbackUrl: 'https://archive.org/download/full-madinah.mp3/call-madinah.mp3.mp3',
    supportsOfflineSave: true,
  },
  {
    id: 'alafasy',
    labelEn: 'Mishary Rashid Alafasy',
    labelAr: 'مشاري راشد العفاسي',
    url: 'https://cdn.aladhan.com/audio/adhans/a4.mp3',
    supportsOfflineSave: false,
  },
  {
    id: 'turkey',
    labelEn: 'Hafiz Mustafa Özcan (Turkey)',
    labelAr: 'حافظ مصطفى أوزجان (تركيا)',
    url: 'https://cdn.aladhan.com/audio/adhans/a2.mp3',
    supportsOfflineSave: false,
  },
  {
    id: 'nafees',
    labelEn: 'Ahmad Al-Nafees',
    labelAr: 'أحمد النفيس',
    url: 'https://cdn.aladhan.com/audio/adhans/a1.mp3',
    supportsOfflineSave: false,
  },
  {
    id: 'zahrani',
    labelEn: 'Mansour Al-Zahrani',
    labelAr: 'منصور الزهراني',
    url: 'https://cdn.aladhan.com/audio/adhans/a11-mansour-al-zahrani.mp3',
    supportsOfflineSave: false,
  },
  {
    id: 'chime',
    labelEn: 'Gentle Alert Chime (Offline)',
    labelAr: 'نغمة تنبيه هادئة (دون إنترنت)',
  },
  {
    id: 'custom',
    labelEn: 'My Custom Audio File',
    labelAr: 'صوت مخصص من جهازك',
  },
];

export const MAX_CUSTOM_AUDIO_BYTES = 8 * 1024 * 1024; // 8 MB

export function getBuiltinAudioCacheId(voiceId: AdhanVoiceId): string {
  return `builtin:${voiceId}`;
}

export function getAdhanVoiceLabel(id: AdhanVoiceId, lang: AppLanguage): string {
  const voice = ADHAN_VOICES.find((v) => v.id === id) ?? ADHAN_VOICES[0];
  return lang === 'ar' ? voice.labelAr : voice.labelEn;
}

export function validateAudioFile(file: File): { valid: boolean; reason?: string } {
  const allowed = [
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/ogg',
    'audio/mp4',
    'audio/x-m4a',
    'audio/aac',
    'audio/webm',
  ];
  const extAllowed = /\.(mp3|wav|ogg|m4a|aac|webm)$/i.test(file.name);
  if (!allowed.includes(file.type) && !extAllowed) {
    return { valid: false, reason: 'Supported audio formats: MP3, WAV, OGG, M4A, AAC, WebM.' };
  }
  if (file.size > MAX_CUSTOM_AUDIO_BYTES) {
    return { valid: false, reason: 'Audio file must be 8 MB or smaller.' };
  }
  return { valid: true };
}

/**
 * Checks IndexedDB for a locally cached copy of a built-in Adhan voice (e.g. Makkah/Madinah).
 */
export async function getCachedBuiltinAdhan(
  voiceId: AdhanVoiceId,
): Promise<StoredAudioRecord | undefined> {
  if (voiceId === 'chime' || voiceId === 'custom') return undefined;
  try {
    return await adhanAudioRepo.get(getBuiltinAudioCacheId(voiceId));
  } catch {
    return undefined;
  }
}

/**
 * Downloads a CORS-enabled built-in Adhan MP3 (such as Makkah or Madinah)
 * and persists it locally inside IndexedDB for instant offline playback.
 */
export async function saveBuiltinAdhanLocally(
  voiceId: AdhanVoiceId,
): Promise<StoredAudioRecord | null> {
  const voice = ADHAN_VOICES.find((v) => v.id === voiceId);
  if (!voice?.url || !voice.supportsOfflineSave) return null;

  const existing = await getCachedBuiltinAdhan(voiceId);
  if (existing && existing.dataUrl.startsWith('data:audio/')) {
    return existing;
  }

  const candidateUrls = [voice.url, voice.fallbackUrl].filter(
    (u): u is string => Boolean(u),
  );

  for (const url of candidateUrls) {
    try {
      const response = await fetch(url, { redirect: 'follow' });
      if (!response.ok) continue;
      const blob = await response.blob();
      if (blob.size < 10_000 || blob.size > MAX_CUSTOM_AUDIO_BYTES) continue;

      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = typeof reader.result === 'string' ? reader.result : '';
          if (result.startsWith('data:audio/')) {
            resolve(result);
          } else {
            // Normalize octet-stream data URLs to audio/mpeg
            const base64Part = result.split(',')[1];
            if (base64Part) resolve(`data:audio/mpeg;base64,${base64Part}`);
            else reject(new Error('Invalid audio encoding'));
          }
        };
        reader.onerror = () => reject(new Error('Unable to read downloaded audio blob'));
        reader.readAsDataURL(blob);
      });

      const { db } = await import('@/src/database/db');
      const record: StoredAudioRecord = {
        id: getBuiltinAudioCacheId(voiceId),
        name: voice.labelAr,
        mimeType: 'audio/mpeg',
        dataUrl,
        sizeBytes: blob.size,
        createdAt: Date.now(),
      };
      await db.adhanAudio.put(record);
      return record;
    } catch {
      // Try fallback URL next
    }
  }
  return null;
}

let activeAudio: HTMLAudioElement | null = null;
const playingListeners = new Set<(playing: boolean) => void>();

function notifyPlaying(state: boolean): void {
  playingListeners.forEach((cb) => cb(state));
}

export function subscribeAdhanPlaying(cb: (playing: boolean) => void): () => void {
  playingListeners.add(cb);
  return () => {
    playingListeners.delete(cb);
  };
}

export function isAdhanPlaying(): boolean {
  return activeAudio !== null && !activeAudio.paused && !activeAudio.ended;
}

export function stopAdhan(): void {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  notifyPlaying(false);
}

/**
 * Offline synthesized soft alert chime used ONLY when 'chime' is explicitly selected.
 */
export function playGentleChime(volume = 0.7): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    const start = ctx.currentTime;
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start + i * 0.22);
      gain.gain.setValueAtTime(0.0001, start + i * 0.22);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.01, volume * 0.25), start + i * 0.22 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + i * 0.22 + 1.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start + i * 0.22);
      osc.stop(start + i * 0.22 + 1.15);
    });
  } catch {
    // Web Audio not available in restricted/test contexts
  }
}

async function tryPlaySrc(
  src: string,
  volume: number,
): Promise<{ ok: true } | { ok: false; autoplayBlocked: boolean }> {
  return new Promise((resolve) => {
    const audio = new Audio();
    audio.volume = volume;
    audio.preload = 'auto';
    audio.src = src;
    activeAudio = audio;

    let settled = false;
    const finish = (res: { ok: true } | { ok: false; autoplayBlocked: boolean }) => {
      if (settled) return;
      settled = true;
      if (!res.ok && activeAudio === audio) {
        activeAudio = null;
        notifyPlaying(false);
      }
      resolve(res);
    };

    audio.addEventListener('ended', () => {
      if (activeAudio === audio) {
        activeAudio = null;
        notifyPlaying(false);
      }
    });

    audio.addEventListener('error', () => {
      finish({ ok: false, autoplayBlocked: false });
    });

    audio.play().then(
      () => {
        notifyPlaying(true);
        finish({ ok: true });
      },
      (err: unknown) => {
        const autoplayBlocked =
          err instanceof DOMException && err.name === 'NotAllowedError';
        finish({ ok: false, autoplayBlocked });
      },
    );
  });
}

export async function playAdhan(opts: {
  voiceId: AdhanVoiceId;
  volume?: number;
  customAudio?: StoredAudioRecord | null;
}): Promise<{
  ok: boolean;
  usedFallback?: boolean;
  usedOfflineCache?: boolean;
  blockedByAutoplay?: boolean;
  error?: string;
}> {
  stopAdhan();
  const vol = Math.min(1, Math.max(0, opts.volume ?? 0.85));

  // Synthesized chime plays ONLY if explicitly selected
  if (opts.voiceId === 'chime') {
    playGentleChime(vol);
    return { ok: true };
  }

  if (opts.voiceId === 'custom') {
    const src = opts.customAudio?.dataUrl;
    if (!src) {
      return { ok: false, error: 'No custom audio file selected.' };
    }
    const res = await tryPlaySrc(src, vol);
    if (res.ok) return { ok: true, usedOfflineCache: true };
    if (res.autoplayBlocked) return { ok: false, blockedByAutoplay: true };
    return { ok: false, error: 'Unable to play custom audio file.' };
  }

  const voice = ADHAN_VOICES.find((v) => v.id === opts.voiceId);
  if (!voice?.url) {
    return { ok: false, error: 'Adhan audio source not found.' };
  }

  // 1. Prefer locally saved IndexedDB MP3 for instant offline playback
  const localCopy = await getCachedBuiltinAdhan(opts.voiceId);
  if (localCopy?.dataUrl) {
    const localRes = await tryPlaySrc(localCopy.dataUrl, vol);
    if (localRes.ok) {
      return { ok: true, usedOfflineCache: true };
    }
    if (localRes.autoplayBlocked) {
      return { ok: false, blockedByAutoplay: true };
    }
  }

  // 2. Stream primary real Adhan MP3
  const primaryRes = await tryPlaySrc(voice.url, vol);
  if (primaryRes.ok) {
    // Opportunistically cache CORS-enabled voices locally in the background
    if (voice.supportsOfflineSave && !localCopy) {
      void saveBuiltinAdhanLocally(opts.voiceId);
    }
    return { ok: true };
  }
  if (primaryRes.autoplayBlocked) {
    return { ok: false, blockedByAutoplay: true };
  }

  // 3. Try real Adhan backup mirror (NEVER substitute music/chime for Makkah/Madinah!)
  if (voice.fallbackUrl) {
    const fallbackRes = await tryPlaySrc(voice.fallbackUrl, vol);
    if (fallbackRes.ok) {
      return { ok: true, usedFallback: true };
    }
    if (fallbackRes.autoplayBlocked) {
      return { ok: false, blockedByAutoplay: true };
    }
  }

  return {
    ok: false,
    error: 'Unable to load Adhan audio. Check connection or upload a local MP3.',
  };
}
