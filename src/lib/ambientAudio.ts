/**
 * 100% offline procedural Web Audio API ambient soundscape generator for Focus Mode.
 * Supports Rain, Night Calm, and White Noise with zero external MP3 requests.
 */

export type AmbientSoundId = 'off' | 'rain' | 'night' | 'white';

export interface AmbientOption {
  id: AmbientSoundId;
  labelEn: string;
  labelAr: string;
}

export const AMBIENT_OPTIONS: AmbientOption[] = [
  { id: 'off', labelEn: 'Off', labelAr: 'إيقاف' },
  { id: 'rain', labelEn: 'Rain', labelAr: 'مطر' },
  { id: 'night', labelEn: 'Night Calm', labelAr: 'هدوء ليلي' },
  { id: 'white', labelEn: 'White Noise', labelAr: 'ضوضاء بيضاء' },
];

let ctx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let sourceNodes: AudioNode[] = [];
let currentSound: AmbientSoundId = 'off';
let currentVolume = 0.4;

const listeners = new Set<(sound: AmbientSoundId, volume: number) => void>();

function notify() {
  listeners.forEach((cb) => cb(currentSound, currentVolume));
}

export function subscribeAmbient(cb: (sound: AmbientSoundId, volume: number) => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function getAmbientState(): { sound: AmbientSoundId; volume: number } {
  return { sound: currentSound, volume: currentVolume };
}

function createNoiseBuffer(audioCtx: AudioContext, type: 'white' | 'pink' | 'brown'): AudioBuffer {
  const bufferSize = audioCtx.sampleRate * 3;
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);

  if (type === 'white') {
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.45;
    }
    return buffer;
  }

  if (type === 'pink') {
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.075;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  // Brown noise for warm night wind / calm ambiance
  let lastOut = 0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    data[i] = (lastOut + 0.02 * white) / 1.02;
    lastOut = data[i];
    data[i] *= 1.8;
  }
  return buffer;
}

function cleanupSources() {
  for (const node of sourceNodes) {
    try {
      if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
        (node as AudioScheduledSourceNode).stop();
      }
      node.disconnect();
    } catch {
      // ignore already stopped nodes
    }
  }
  sourceNodes = [];
}

export function stopAmbient(): void {
  if (masterGain && ctx) {
    const now = ctx.currentTime;
    try {
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setTargetAtTime(0.0001, now, 0.08);
    } catch {
      // ignore
    }
  }
  setTimeout(() => {
    if (currentSound === 'off') {
      cleanupSources();
    }
  }, 260);
  currentSound = 'off';
  notify();
}

export function setAmbientVolume(volume: number): void {
  currentVolume = Math.min(1, Math.max(0.05, volume));
  if (masterGain && ctx && currentSound !== 'off') {
    masterGain.gain.setTargetAtTime(currentVolume * 0.65, ctx.currentTime, 0.08);
  }
  notify();
}

export function startAmbient(sound: AmbientSoundId, volume = currentVolume): boolean {
  if (sound === 'off') {
    stopAmbient();
    return true;
  }

  currentVolume = Math.min(1, Math.max(0.05, volume));

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    if (!ctx) {
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    cleanupSources();

    if (!masterGain) {
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.0001;
      masterGain.connect(ctx.destination);
    }

    if (sound === 'rain') {
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer(ctx, 'pink');
      noise.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 1850;

      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 260;

      // Gentle rain intensity swell LFO
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 0.12;
      lfoGain.gain.value = 320;
      lfo.connect(lfoGain);
      lfoGain.connect(lowpass.frequency);

      noise.connect(highpass);
      highpass.connect(lowpass);
      lowpass.connect(masterGain);

      noise.start();
      lfo.start();
      sourceNodes = [noise, highpass, lowpass, lfo, lfoGain];
    } else if (sound === 'night') {
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer(ctx, 'brown');
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;

      // Very soft calm harmonic hum (A2)
      const drone = ctx.createOscillator();
      const droneGain = ctx.createGain();
      drone.type = 'sine';
      drone.frequency.value = 110;
      droneGain.gain.value = 0.05;

      noise.connect(filter);
      filter.connect(masterGain);
      drone.connect(droneGain);
      droneGain.connect(masterGain);

      noise.start();
      drone.start();
      sourceNodes = [noise, filter, drone, droneGain];
    } else {
      // Smooth band-limited white noise
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer(ctx, 'white');
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2800;

      noise.connect(filter);
      filter.connect(masterGain);

      noise.start();
      sourceNodes = [noise, filter];
    }

    masterGain.gain.cancelScheduledValues(ctx.currentTime);
    masterGain.gain.setTargetAtTime(currentVolume * 0.65, ctx.currentTime, 0.25);

    currentSound = sound;
    notify();
    return true;
  } catch {
    currentSound = 'off';
    notify();
    return false;
  }
}
