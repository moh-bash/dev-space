import type { AdhanVoiceId, AppLanguage, StoredAudioRecord } from '@/src/types';

export interface AdhanVoiceOption {
  id: AdhanVoiceId;
  labelEn: string;
  labelAr: string;
  url?: string;
}

export const ADHAN_VOICES: AdhanVoiceOption[] = [
  {
    id: 'makkah',
    labelEn: 'Makkah — Masjid al-Haram',
    labelAr: 'أذان الحرم المكي — مكة المكرمة',
    url: 'https://archive.org/download/full-madinah.mp3/full-makkah.mp3.mp3',
  },
  {
    id: 'madinah',
    labelEn: 'Madinah — Masjid an-Nabawi',
    labelAr: 'أذان المسجد النبوي — المدينة المنورة',
    url: 'https://archive.org/download/full-madinah.mp3/full-madinah.mp3.mp3',
  },
  {
    id: 'alafasy',
    labelEn: 'Mishary Rashid Alafasy',
    labelAr: 'مشاري راشد العفاسي',
    url: 'https://cdn.aladhan.com/audio/adhans/a4.mp3',
  },
  {
    id: 'turkey',
    labelEn: 'Hafiz Mustafa Özcan (Turkey)',
    labelAr: 'حافظ مصطفى أوزجان (تركيا)',
    url: 'https://cdn.aladhan.com/audio/adhans/a2.mp3',
  },
  {
    id: 'nafees',
    labelEn: 'Ahmad Al-Nafees',
    labelAr: 'أحمد النفيس',
    url: 'https://cdn.aladhan.com/audio/adhans/a1.mp3',
  },
  {
    id: 'zahrani',
    labelEn: 'Mansour Al-Zahrani',
    labelAr: 'منصور الزهراني',
    url: 'https://cdn.aladhan.com/audio/adhans/a11-mansour-al-zahrani.mp3',
  },
  {
    id: 'chime',
    labelEn: 'Gentle Offline Chime',
    labelAr: 'تنبيه هادئ (يعمل دون إنترنت)',
  },
  {
    id: 'custom',
    labelEn: 'My Custom Audio File',
    labelAr: 'صوت مخصص من جهازك',
  },
];

export const MAX_CUSTOM_AUDIO_BYTES = 8 * 1024 * 1024; // 8 MB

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

let activeAudio: HTMLAudioElement | null = null;
let playingListeners = new Set<(playing: boolean) => void>();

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
 * Offline synthesized soft harmonic chime used when 'chime' is selected
 * or as a reliable fallback if a remote MP3 cannot load.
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

export async function playAdhan(opts: {
  voiceId: AdhanVoiceId;
  volume?: number;
  customAudio?: StoredAudioRecord | null;
}): Promise<{ ok: boolean; usedFallback?: boolean; blockedByAutoplay?: boolean }> {
  stopAdhan();
  const vol = Math.min(1, Math.max(0, opts.volume ?? 0.85));

  if (opts.voiceId === 'chime') {
    playGentleChime(vol);
    return { ok: true };
  }

  let src: string | undefined;
  if (opts.voiceId === 'custom') {
    src = opts.customAudio?.dataUrl;
  } else {
    src = ADHAN_VOICES.find((v) => v.id === opts.voiceId)?.url;
  }

  if (!src) {
    playGentleChime(vol);
    return { ok: true, usedFallback: true };
  }

  try {
    const audio = new Audio(src);
    audio.volume = vol;
    audio.preload = 'auto';
    activeAudio = audio;

    audio.addEventListener('ended', () => {
      if (activeAudio === audio) {
        activeAudio = null;
        notifyPlaying(false);
      }
    });
    audio.addEventListener('error', () => {
      if (activeAudio === audio) {
        activeAudio = null;
        notifyPlaying(false);
      }
    });

    await audio.play();
    notifyPlaying(true);
    return { ok: true };
  } catch (err) {
    activeAudio = null;
    notifyPlaying(false);
    if (err instanceof DOMException && err.name === 'NotAllowedError') {
      return { ok: false, blockedByAutoplay: true };
    }
    playGentleChime(vol);
    return { ok: true, usedFallback: true };
  }
}
