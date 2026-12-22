import { EventId } from '../game/state';
import { getAudioPrefs, subscribeAudioPrefs } from './prefs';

export type SfxId =
  | 'click'
  | 'popup_open'
  | 'popup_close'
  | 'pack_pick'
  | 'cash'
  | 'energy_up'
  | 'charge'
  | 'phone_open'
  | 'phone_ring'
  | 'saathi_ping'
  | 'error'
  | 'auto_horn'
  | 'bus_horn'
  | 'bike_rev'
  | 'footstep'
  | 'train_horn'
  | 'crossing_bell'
  | 'chai_pour'
  | 'shortcut_found'
  | 'kaka_help'
  | 'kaka_ignore'
  | 'rain_start'
  | 'gate_open'
  | 'gate_lock'
  | 'stamp_slam'
  | 'forced_rest'
  | 'ending_good'
  | 'ending_warm'
  | 'ending_bad'
  | 'wrong_way';

type AudioCtxCtor = typeof AudioContext;

let ctx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let rainGain: GainNode | null = null;
let rainSource: AudioBufferSourceNode | null = null;
let rainWanted = false;
let lastFootstepMs = 0;
let lastAmbientHonkMs = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const win = window as Window & { webkitAudioContext?: AudioCtxCtor };
    const Ctor = window.AudioContext ?? win.webkitAudioContext;
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  return ctx;
}

function getNoiseBuffer(ac: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ac.sampleRate) {
    return noiseBuffer;
  }
  const length = ac.sampleRate * 2;
  const buf = ac.createBuffer(1, length, ac.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    // Soft pink-ish tilt for rain, steam, and air brakes
    last = (last + 0.04 * white) / 1.04;
    data[i] = Math.max(-1, Math.min(1, last * 2.4 + white * 0.25));
  }
  noiseBuffer = buf;
  return buf;
}

export function unlockAudio(): void {
  const ac = getAudioContext();
  if (ac && rainWanted) {
    syncRainNode();
  }
}

function tone(
  ac: AudioContext,
  freq: number,
  duration: number,
  options?: {
    type?: OscillatorType;
    endFreq?: number;
    gain?: number;
    delay?: number;
    attack?: number;
  },
): void {
  const now = ac.currentTime + (options?.delay ?? 0);
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = options?.type ?? 'triangle';
  osc.frequency.setValueAtTime(freq, now);
  if (options?.endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, options.endFreq), now + duration);
  }
  const peak = options?.gain ?? 0.12;
  const attack = Math.min(options?.attack ?? 0.012, duration * 0.4);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(peak, now + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function noiseBurst(
  ac: AudioContext,
  duration: number,
  options?: {
    filterType?: BiquadFilterType;
    freq?: number;
    endFreq?: number;
    q?: number;
    gain?: number;
    delay?: number;
  },
): void {
  const now = ac.currentTime + (options?.delay ?? 0);
  const src = ac.createBufferSource();
  src.buffer = getNoiseBuffer(ac);
  const filter = ac.createBiquadFilter();
  filter.type = options?.filterType ?? 'bandpass';
  filter.frequency.setValueAtTime(options?.freq ?? 1200, now);
  if (options?.endFreq !== undefined) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, options.endFreq), now + duration);
  }
  filter.Q.value = options?.q ?? 1.2;
  const g = ac.createGain();
  const peak = options?.gain ?? 0.1;
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(peak, now + Math.min(0.02, duration * 0.3));
  g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  src.connect(filter);
  filter.connect(g);
  g.connect(ac.destination);
  src.start(now, Math.random() * 0.8, duration + 0.04);
}

function syncRainNode(): void {
  const active = rainWanted && !getAudioPrefs().sfxMuted;
  if (!active) {
    if (rainGain && ctx) {
      try {
        const now = ctx.currentTime;
        rainGain.gain.cancelScheduledValues(now);
        rainGain.gain.setTargetAtTime(0.0001, now, 0.18);
      } catch {
        // Ignore teardown races
      }
    }
    return;
  }

  const ac = getAudioContext();
  if (!ac || ac.state === 'suspended') return;

  if (!rainSource || !rainGain) {
    const src = ac.createBufferSource();
    src.buffer = getNoiseBuffer(ac);
    src.loop = true;

    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1450;
    filter.Q.value = 0.55;

    const g = ac.createGain();
    g.gain.value = 0.0001;

    src.connect(filter);
    filter.connect(g);
    g.connect(ac.destination);
    src.start();
    rainSource = src;
    rainGain = g;
  }

  try {
    const now = ac.currentTime;
    rainGain.gain.cancelScheduledValues(now);
    rainGain.gain.setTargetAtTime(0.045, now, 0.25);
  } catch {
    // Ignore audio context edge cases
  }
}

export function setRainAmbience(active: boolean): void {
  rainWanted = active;
  syncRainNode();
}

subscribeAudioPrefs(() => {
  syncRainNode();
});

export function playSfx(id: SfxId, volumeScale = 1): void {
  if (typeof window === 'undefined' || getAudioPrefs().sfxMuted) return;

  const nowMs = Date.now();
  if (id === 'footstep') {
    if (nowMs - lastFootstepMs < 290) return;
    lastFootstepMs = nowMs;
  }

  const ac = getAudioContext();
  if (!ac) return;
  const v = Math.max(0.1, Math.min(1.5, volumeScale));

  switch (id) {
    case 'click':
      tone(ac, 520, 0.06, { type: 'triangle', endFreq: 380, gain: 0.08 * v });
      break;
    case 'popup_open':
      noiseBurst(ac, 0.09, { filterType: 'bandpass', freq: 900, endFreq: 1900, q: 1.4, gain: 0.07 * v });
      tone(ac, 390, 0.08, { type: 'sine', endFreq: 560, gain: 0.05 * v });
      break;
    case 'popup_close':
      noiseBurst(ac, 0.07, { filterType: 'lowpass', freq: 1100, endFreq: 420, gain: 0.06 * v });
      tone(ac, 340, 0.07, { type: 'sine', endFreq: 240, gain: 0.04 * v });
      break;
    case 'pack_pick':
      noiseBurst(ac, 0.12, { filterType: 'highpass', freq: 1800, gain: 0.06 * v });
      tone(ac, 523, 0.11, { type: 'triangle', gain: 0.09 * v });
      tone(ac, 659, 0.14, { type: 'triangle', gain: 0.1 * v, delay: 0.06 });
      break;
    case 'cash':
      // Bright coin clink
      tone(ac, 1480, 0.12, { type: 'sine', gain: 0.08 * v });
      tone(ac, 1975, 0.18, { type: 'sine', gain: 0.09 * v, delay: 0.055 });
      break;
    case 'energy_up':
      tone(ac, 440, 0.12, { type: 'triangle', gain: 0.08 * v });
      tone(ac, 554, 0.12, { type: 'triangle', gain: 0.08 * v, delay: 0.07 });
      tone(ac, 659, 0.22, { type: 'triangle', gain: 0.1 * v, delay: 0.14 });
      break;
    case 'charge':
      tone(ac, 360, 0.22, { type: 'sine', endFreq: 880, gain: 0.09 * v });
      tone(ac, 880, 0.16, { type: 'triangle', gain: 0.07 * v, delay: 0.18 });
      break;
    case 'phone_open':
      tone(ac, 620, 0.08, { type: 'sine', endFreq: 840, gain: 0.07 * v });
      tone(ac, 960, 0.1, { type: 'sine', gain: 0.06 * v, delay: 0.06 });
      break;
    case 'phone_ring':
      // Classic double phone ring
      tone(ac, 440, 0.24, { type: 'sine', gain: 0.07 * v });
      tone(ac, 480, 0.24, { type: 'sine', gain: 0.06 * v });
      tone(ac, 440, 0.24, { type: 'sine', gain: 0.07 * v, delay: 0.34 });
      tone(ac, 480, 0.24, { type: 'sine', gain: 0.06 * v, delay: 0.34 });
      break;
    case 'saathi_ping':
      tone(ac, 784, 0.14, { type: 'sine', gain: 0.07 * v });
      tone(ac, 1046, 0.2, { type: 'sine', gain: 0.08 * v, delay: 0.09 });
      break;
    case 'error':
      tone(ac, 210, 0.1, { type: 'square', endFreq: 165, gain: 0.06 * v });
      tone(ac, 175, 0.14, { type: 'square', endFreq: 135, gain: 0.06 * v, delay: 0.11 });
      break;
    case 'auto_horn':
      // Classic Indian auto-rickshaw dual beep
      for (const d of [0, 0.17]) {
        tone(ac, 466, 0.11, { type: 'sawtooth', gain: 0.055 * v, delay: d });
        tone(ac, 587, 0.11, { type: 'triangle', gain: 0.05 * v, delay: d });
      }
      break;
    case 'bus_horn':
      // Deep city bus air horn + brake hiss
      tone(ac, 196, 0.36, { type: 'sawtooth', gain: 0.075 * v });
      tone(ac, 247, 0.36, { type: 'sawtooth', gain: 0.065 * v });
      noiseBurst(ac, 0.32, { filterType: 'highpass', freq: 2400, gain: 0.06 * v, delay: 0.22 });
      break;
    case 'bike_rev':
      tone(ac, 95, 0.16, { type: 'sawtooth', endFreq: 210, gain: 0.075 * v });
      tone(ac, 175, 0.22, { type: 'sawtooth', endFreq: 120, gain: 0.06 * v, delay: 0.15 });
      break;
    case 'footstep':
      noiseBurst(ac, 0.045, { filterType: 'lowpass', freq: 620 + Math.random() * 180, gain: 0.055 * v });
      tone(ac, 120 + Math.random() * 25, 0.045, { type: 'sine', endFreq: 68, gain: 0.04 * v });
      break;
    case 'train_horn':
      // Indian Railways two-tone chord horn
      tone(ac, 311, 0.62, { type: 'sawtooth', gain: 0.065 * v, attack: 0.05 });
      tone(ac, 415, 0.62, { type: 'triangle', gain: 0.06 * v, attack: 0.05 });
      tone(ac, 311, 0.48, { type: 'sawtooth', gain: 0.06 * v, delay: 0.72, attack: 0.04 });
      tone(ac, 415, 0.48, { type: 'triangle', gain: 0.055 * v, delay: 0.72, attack: 0.04 });
      break;
    case 'crossing_bell':
      for (const d of [0, 0.24, 0.48]) {
        tone(ac, 1245, 0.18, { type: 'sine', gain: 0.075 * v, delay: d });
        tone(ac, 2490, 0.09, { type: 'sine', gain: 0.03 * v, delay: d });
      }
      break;
    case 'chai_pour':
      noiseBurst(ac, 0.34, { filterType: 'bandpass', freq: 2100, endFreq: 3200, q: 2.2, gain: 0.065 * v });
      tone(ac, 1680, 0.1, { type: 'sine', gain: 0.06 * v, delay: 0.3 });
      tone(ac, 2040, 0.12, { type: 'sine', gain: 0.05 * v, delay: 0.37 });
      break;
    case 'shortcut_found':
      tone(ac, 587, 0.12, { type: 'triangle', gain: 0.08 * v });
      tone(ac, 784, 0.12, { type: 'triangle', gain: 0.08 * v, delay: 0.07 });
      tone(ac, 1046, 0.26, { type: 'sine', gain: 0.1 * v, delay: 0.14 });
      break;
    case 'kaka_help':
      tone(ac, 392, 0.22, { type: 'triangle', gain: 0.08 * v });
      tone(ac, 494, 0.24, { type: 'triangle', gain: 0.08 * v, delay: 0.09 });
      tone(ac, 587, 0.34, { type: 'sine', gain: 0.09 * v, delay: 0.18 });
      break;
    case 'kaka_ignore':
      tone(ac, 330, 0.18, { type: 'triangle', endFreq: 262, gain: 0.075 * v });
      tone(ac, 247, 0.26, { type: 'sine', endFreq: 196, gain: 0.07 * v, delay: 0.14 });
      break;
    case 'rain_start':
      tone(ac, 110, 0.55, { type: 'sine', endFreq: 52, gain: 0.08 * v });
      noiseBurst(ac, 0.75, { filterType: 'lowpass', freq: 520, endFreq: 180, gain: 0.11 * v });
      break;
    case 'gate_open':
      noiseBurst(ac, 0.26, { filterType: 'bandpass', freq: 420, endFreq: 780, q: 3.5, gain: 0.07 * v });
      tone(ac, 523, 0.16, { type: 'triangle', gain: 0.09 * v, delay: 0.14 });
      tone(ac, 659, 0.18, { type: 'triangle', gain: 0.09 * v, delay: 0.24 });
      tone(ac, 784, 0.32, { type: 'triangle', gain: 0.1 * v, delay: 0.34 });
      break;
    case 'gate_lock':
      noiseBurst(ac, 0.12, { filterType: 'bandpass', freq: 950, q: 4, gain: 0.11 * v });
      tone(ac, 130, 0.26, { type: 'sawtooth', endFreq: 72, gain: 0.09 * v });
      tone(ac, 220, 0.14, { type: 'square', endFreq: 150, gain: 0.05 * v, delay: 0.1 });
      break;
    case 'stamp_slam':
      noiseBurst(ac, 0.09, { filterType: 'lowpass', freq: 720, gain: 0.14 * v });
      tone(ac, 140, 0.14, { type: 'triangle', endFreq: 48, gain: 0.15 * v });
      break;
    case 'forced_rest':
      tone(ac, 320, 0.28, { type: 'sine', endFreq: 210, gain: 0.08 * v });
      tone(ac, 230, 0.34, { type: 'sine', endFreq: 145, gain: 0.075 * v, delay: 0.2 });
      break;
    case 'ending_good':
      tone(ac, 523, 0.18, { type: 'triangle', gain: 0.09 * v });
      tone(ac, 659, 0.18, { type: 'triangle', gain: 0.09 * v, delay: 0.11 });
      tone(ac, 784, 0.2, { type: 'triangle', gain: 0.09 * v, delay: 0.22 });
      tone(ac, 1046, 0.45, { type: 'triangle', gain: 0.11 * v, delay: 0.34 });
      break;
    case 'ending_warm':
      tone(ac, 392, 0.24, { type: 'sine', gain: 0.09 * v });
      tone(ac, 494, 0.24, { type: 'sine', gain: 0.08 * v, delay: 0.14 });
      tone(ac, 587, 0.32, { type: 'sine', gain: 0.09 * v, delay: 0.28 });
      tone(ac, 784, 0.5, { type: 'triangle', gain: 0.08 * v, delay: 0.44 });
      break;
    case 'ending_bad':
      tone(ac, 294, 0.28, { type: 'triangle', gain: 0.085 * v });
      tone(ac, 277, 0.28, { type: 'triangle', gain: 0.08 * v, delay: 0.24 });
      tone(ac, 261, 0.45, { type: 'sawtooth', endFreq: 196, gain: 0.065 * v, delay: 0.48 });
      break;
    case 'wrong_way':
      tone(ac, 420, 0.14, { type: 'triangle', endFreq: 560, gain: 0.07 * v });
      tone(ac, 540, 0.18, { type: 'triangle', endFreq: 310, gain: 0.07 * v, delay: 0.13 });
      break;
  }
}

export function playAmbientHonk(): void {
  const now = Date.now();
  if (now - lastAmbientHonkMs < 3500) return;
  lastAmbientHonkMs = now;
  playSfx('auto_horn', 0.42);
}

export function playEventSfx(eventId: EventId): void {
  switch (eventId) {
    case 'bus_breakdown':
      playSfx('bus_horn', 0.85);
      playSfx('bike_rev', 0.55);
      break;
    case 'rail_crossing':
      playSfx('crossing_bell', 0.9);
      break;
    case 'fuel_low':
      playSfx('bike_rev', 0.7);
      playSfx('error', 0.65);
      break;
    case 'sudden_rain':
      playSfx('rain_start', 0.9);
      break;
    case 'crossing_jam':
      playSfx('crossing_bell', 0.8);
      playSfx('auto_horn', 0.75);
      break;
    case 'wrong_direction':
      playSfx('wrong_way', 0.85);
      break;
  }
}
