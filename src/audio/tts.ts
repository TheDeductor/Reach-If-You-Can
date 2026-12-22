import { NpcId } from '../data/npcs';
import { getAudioPrefs, subscribeAudioPrefs } from './prefs';

interface VoiceProfile {
  rate: number;
  pitch: number;
  volume: number;
  preferFemale?: boolean;
  preferIndian?: boolean;
}

/** Distinct speech personality for every character in the game. */
const VOICE_PROFILES: Record<NpcId, VoiceProfile> = {
  raju: { rate: 1.08, pitch: 0.92, volume: 0.95, preferIndian: true },
  rohan: { rate: 1.15, pitch: 1.14, volume: 0.9, preferIndian: true },
  sharma: { rate: 0.88, pitch: 0.86, volume: 0.95, preferIndian: true },
  kaka: { rate: 0.78, pitch: 0.76, volume: 0.95, preferIndian: true },
  yadav: { rate: 0.93, pitch: 0.7, volume: 1.0, preferIndian: true },
  saathi: { rate: 1.06, pitch: 1.24, volume: 0.88, preferFemale: true, preferIndian: true },
  narrator: { rate: 1.0, pitch: 1.0, volume: 0.86, preferIndian: true },
};

const PLACEHOLDER_LINES = new Set([
  '...',
  'Soch raha hoon...',
  'Raste ka haal dekh raha hoon...',
  'Ghadi dekh raha hoon...',
  'Route calculate kar raha hoon...',
  'Chalo nikalte hain...',
  'Thinking...',
]);

let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesReady = false;

function getSynth(): SpeechSynthesis | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }
  return window.speechSynthesis;
}

function refreshVoices(): void {
  const synth = getSynth();
  if (!synth) return;
  try {
    cachedVoices = synth.getVoices();
    voicesReady = cachedVoices.length > 0;
  } catch {
    cachedVoices = [];
  }
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoices();
  try {
    window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
  } catch {
    window.speechSynthesis.onvoiceschanged = refreshVoices;
  }
}

const FEMALE_HINT = /female|heera|neerja|priya|aditi|samantha|zira|veena|lekha|aria|sonia/i;
const MALE_HINT = /male|ravi|prabhat|david|mark|george|rishi|daniel/i;

function pickVoiceForNpc(npcId: NpcId): SpeechSynthesisVoice | null {
  if (!voicesReady) refreshVoices();
  if (cachedVoices.length === 0) return null;

  const profile = VOICE_PROFILES[npcId];
  const score = (v: SpeechSynthesisVoice): number => {
    const lang = v.lang.toLowerCase();
    const name = v.name;
    let s = 0;
    if (profile.preferIndian) {
      if (lang === 'en-in') s += 40;
      else if (lang.startsWith('hi-')) s += 28;
      else if (lang.startsWith('en-gb') || lang.startsWith('en-us')) s += 14;
      else if (lang.startsWith('en')) s += 10;
    } else if (lang.startsWith('en')) {
      s += 10;
    }
    if (/natural|neural|google|microsoft/i.test(name)) s += 8;
    if (profile.preferFemale) {
      if (FEMALE_HINT.test(name)) s += 18;
      if (MALE_HINT.test(name)) s -= 10;
    } else if (npcId !== 'narrator') {
      if (MALE_HINT.test(name)) s += 10;
    }
    return s;
  };

  // Pick a ranked pool so distinct characters can land on different voices when available.
  const ranked = [...cachedVoices].sort((a, b) => score(b) - score(a));
  const topScore = ranked[0] ? score(ranked[0]) : 0;
  const closePool = ranked.filter((v) => score(v) >= topScore - 14);
  if (closePool.length <= 1) return ranked[0] ?? null;

  const offsetMap: Record<NpcId, number> = {
    raju: 0,
    rohan: 1,
    sharma: 2,
    kaka: 3,
    yadav: 4,
    saathi: 0,
    narrator: 1,
  };
  return closePool[offsetMap[npcId] % closePool.length] ?? ranked[0] ?? null;
}

export function stopSpeaking(): void {
  const synth = getSynth();
  if (!synth) return;
  try {
    synth.cancel();
  } catch {
    // Ignore synth cancel errors
  }
}

export function isPlaceholderLine(text: string): boolean {
  const trimmed = text.trim();
  return trimmed.length === 0 || PLACEHOLDER_LINES.has(trimmed);
}

/** Speak a character line with that NPC's tuned voice profile. Safe no-op if muted or unsupported. */
export function speakNpcLine(
  npcId: NpcId,
  text: string,
  options?: { force?: boolean },
): void {
  if (!options?.force && getAudioPrefs().ttsMuted) return;
  const synth = getSynth();
  if (!synth) return;
  const cleaned = text
    .replace(/₹\s*(\d+)/g, '$1 rupees')
    .replace(/[←→·•]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (isPlaceholderLine(cleaned)) return;

  try {
    synth.cancel();
    const utter = new SpeechSynthesisUtterance(cleaned);
    const profile = VOICE_PROFILES[npcId];
    const voice = pickVoiceForNpc(npcId);
    if (voice) {
      utter.voice = voice;
      utter.lang = voice.lang;
    } else {
      utter.lang = 'en-IN';
    }
    utter.rate = profile.rate;
    utter.pitch = profile.pitch;
    utter.volume = profile.volume;
    synth.speak(utter);
  } catch {
    // Ignore browser speech errors (autoplay block, unavailable engine)
  }
}

subscribeAudioPrefs((prefs) => {
  if (prefs.ttsMuted) {
    stopSpeaking();
  }
});
