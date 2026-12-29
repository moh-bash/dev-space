export type StartupSoundMode = 'off' | 'chime' | 'ayah';

export interface StartupAyahOption {
  id: string;
  labelAr: string;
  labelEn: string;
  textAr: string;
  audioUrl: string;
}

export const STARTUP_AYAHS: StartupAyahOption[] = [
  {
    id: '1:1',
    labelAr: 'البسملة (الفاتحة: 1)',
    labelEn: 'Bismillah (Al-Fatihah 1:1)',
    textAr: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    audioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/1.mp3',
  },
  {
    id: '94:5',
    labelAr: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا (الشرح: 5)',
    labelEn: 'With hardship comes ease (94:5)',
    textAr: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا',
    audioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/6095.mp3',
  },
  {
    id: '13:28',
    labelAr: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ (الرعد: 28)',
    labelEn: 'In remembrance hearts find rest (13:28)',
    textAr: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    audioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/1735.mp3',
  },
  {
    id: '2:255',
    labelAr: 'آية الكرسي (البقرة: 255)',
    labelEn: 'Ayat al-Kursi (2:255)',
    textAr: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ',
    audioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/262.mp3',
  },
];

let activeStartupAudio: HTMLAudioElement | null = null;
let sessionPlayed = false;
let pendingUnlockCleanup: (() => void) | null = null;

export function stopStartupSound(): void {
  if (pendingUnlockCleanup) {
    pendingUnlockCleanup();
    pendingUnlockCleanup = null;
  }
  if (activeStartupAudio) {
    activeStartupAudio.pause();
    activeStartupAudio.currentTime = 0;
    activeStartupAudio = null;
  }
}

export function playStartupChime(volume = 0.6): boolean {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const vol = Math.min(1, Math.max(0.05, volume)) * 0.22;
    const start = ctx.currentTime;
    // Soft modern ascending triad (F4 -> C5 -> F5) with warm harmonics
    const notes = [
      { freq: 349.23, delay: 0, dur: 1.0 },
      { freq: 523.25, delay: 0.11, dur: 1.1 },
      { freq: 698.46, delay: 0.22, dur: 1.3 },
    ];
    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, start + n.delay);
      gain.gain.setValueAtTime(0.0001, start + n.delay);
      gain.gain.exponentialRampToValueAtTime(vol, start + n.delay + 0.045);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + n.delay + n.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start + n.delay);
      osc.stop(start + n.delay + n.dur + 0.05);
    }
    return true;
  } catch {
    return false;
  }
}

export async function playStartupSound(opts: {
  mode: StartupSoundMode;
  ayahId?: string;
  volume?: number;
  preview?: boolean;
}): Promise<{ ok: boolean; blockedByAutoplay?: boolean }> {
  const { mode, ayahId = '1:1', volume = 0.6, preview = false } = opts;
  if (mode === 'off') return { ok: true };
  if (!preview && sessionPlayed) return { ok: true };

  stopStartupSound();
  const vol = Math.min(1, Math.max(0, volume));

  if (mode === 'chime') {
    const ok = playStartupChime(vol);
    if (!preview && ok) sessionPlayed = true;
    return { ok };
  }

  const ayah = STARTUP_AYAHS.find((a) => a.id === ayahId) ?? STARTUP_AYAHS[0];
  try {
    const audio = new Audio(ayah.audioUrl);
    audio.volume = vol;
    audio.preload = 'auto';
    activeStartupAudio = audio;
    audio.addEventListener('ended', () => {
      if (activeStartupAudio === audio) activeStartupAudio = null;
    });
    audio.addEventListener('error', () => {
      if (activeStartupAudio === audio) activeStartupAudio = null;
    });
    await audio.play();
    if (!preview) sessionPlayed = true;
    return { ok: true };
  } catch (err) {
    activeStartupAudio = null;
    const blockedByAutoplay =
      err instanceof DOMException && err.name === 'NotAllowedError';
    if (!preview && blockedByAutoplay) {
      // Respect browser autoplay policy: play once on user's very first interaction
      const onFirstGesture = () => {
        if (pendingUnlockCleanup) {
          pendingUnlockCleanup();
          pendingUnlockCleanup = null;
        }
        void playStartupSound({ mode, ayahId, volume: vol, preview: false });
      };
      window.addEventListener('pointerdown', onFirstGesture, { once: true, passive: true });
      window.addEventListener('keydown', onFirstGesture, { once: true, passive: true });
      pendingUnlockCleanup = () => {
        window.removeEventListener('pointerdown', onFirstGesture);
        window.removeEventListener('keydown', onFirstGesture);
      };
    }
    return { ok: false, blockedByAutoplay };
  }
}

export function resetStartupSoundSession(): void {
  sessionPlayed = false;
  stopStartupSound();
}
