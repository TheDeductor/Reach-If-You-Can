import { NpcId, NpcMood } from '../data/npcs';
import { getAudioPrefs, subscribeAudioPrefs } from './prefs';

interface VoiceProfile {
  rate: number;
  pitch: number;
  volume: number;
}

export interface SpeakOptions {
  force?: boolean;
  mood?: NpcMood;
  clipHint?: string;
}

/**
 * Distinct ALL-MALE speech personalities for every character.
 * Used only as a secondary fallback when an Indian male browser voice is installed.
 */
const VOICE_PROFILES: Record<NpcId, VoiceProfile> = {
  raju: { rate: 1.06, pitch: 0.92, volume: 0.96 },
  rohan: { rate: 1.12, pitch: 1.08, volume: 0.92 },
  sharma: { rate: 0.88, pitch: 0.86, volume: 0.95 },
  kaka: { rate: 0.78, pitch: 0.78, volume: 0.95 },
  yadav: { rate: 0.92, pitch: 0.72, volume: 1.0 },
  saathi: { rate: 1.04, pitch: 0.98, volume: 0.92 },
  narrator: { rate: 1.0, pitch: 0.95, volume: 0.9 },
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

/** Pre-rendered neural Indian MALE MP3 clips (hi-IN-MadhurNeural & en-IN-PrabhatNeural). */
export const EXACT_CLIP_MAP: Record<string, string> = {
  'Ek cheez bag mein daal lo — baaki sab raste pe dekha jayega.': 'narrator_pack_start',
  'Naya din, wahi rush! Ek cheez bag mein daalo.': 'narrator_pack_reset',
  'Power bank laga diya! Phone battery +40%.': 'narrator_powerbank',
  'Tiffin kha liya! Energy +25.': 'narrator_tiffin',
  '8:10 AM. Alarm snooze karna bhaari pad gaya. Choose wisely!': 'narrator_alarm',
  'College gate? Seedha ₹180 lagega boss, subah ka rush hai!': 'raju_intro',
  'Jao bhai, paidal hi chalo phir! (3 min gaye)': 'raju_walk_away',
  'Itna kam? Itne mein toh auto start bhi nahi hota bhai! Sahi daam bolo.': 'raju_annoyed',
  'Aa raha hoon, bas paanch minute. Fuel ka ₹50 ready rakhna yaar!': 'rohan_call',
  'Pehle chai, phir raasta. Jaldi mein ho toh shortcut pooch lo.': 'sharma_intro',
  'Garam chai + bun pakdo. Energy waapas aa rahi hai!': 'sharma_bought',
  'Peeche wali gali seedha gate pe nikalti hai — sirf 5 min aur kam thakaan!': 'sharma_shortcut_dry',
  'Peeche wali gali se 8 min lagenge, par baarish se keechad hoga — energy zyada jayegi.': 'sharma_shortcut_rain',
  'Beta... zara bataoge, Civil Hospital kis taraf padta hai? Aankhein kamzor hain.': 'kaka_intro',
  'Jeete raho beta. Bhagwan tumhara paper accha karwaye. Main bete ko phone karke batata hoon.': 'kaka_help',
  'Theek hai beta, jaao... main kisi aur se pooch leta hoon.': 'kaka_ignore',
  'Time matlab time. Shaabash, andar jaao aur hall dhoondh lo.': 'yadav_on_time',
  'Gate band tha... par mere pitaji ka phone aaya tha. Tumne unki madad ki thi. Jaldi andar jaao!': 'yadav_kaka_saves',
  '9:30 nikal gaya hai! Gate band ho chuka. Ek baat kehna hai toh bol do, par rule rule hai.': 'yadav_needs_plea',
  'Samajh raha hoon beta, par time matlab time. Aaj nahi khul sakta gate.': 'yadav_plea_rejected',
  '9:35 ke baad koi entry nahi. Agli baar time pe nikalna.': 'yadav_too_late',
};

export const PATTERN_CLIPS: ReadonlyArray<{ match: RegExp; clip: string }> = [
  { match: /Ghar se nikalne ka waqt — kaise jaoge college\?/i, clip: 'narrator_departure' },
  { match: /Sharma ji ki gali khuli hai — gate tak ka aakhri dash!/i, clip: 'last_leg_shortcut' },
  { match: /Gate band hone se pehle aakhri dash!/i, clip: 'last_leg_main' },
  { match: /Chalo theek hai, ₹\d+ mein chalte hain/i, clip: 'raju_accept_generic' },
  { match: /₹\d+ done! Chalo fast\./i, clip: 'raju_done_fast' },
  { match: /Arre beta, petrol ka bhav dekha hai\?/i, clip: 'raju_counter_hint' },
  { match: /Aakhiri daam ₹\d+ hai\./i, clip: 'raju_final_generic' },
  { match: /Bus ke bonnet se smoke nikal raha hai/i, clip: 'ev_bus_breakdown' },
  { match: /Door se train ka horn baj gaya/i, clip: 'ev_rail_crossing' },
  { match: /Bike ka fuel needle bilkul red line/i, clip: 'ev_fuel_low' },
  { match: /Aasman achanak kala ho gaya/i, clip: 'ev_sudden_rain' },
  { match: /Phatak abhi band hua hai/i, clip: 'ev_crossing_jam' },
  { match: /Ek uncle bade confidence se/i, clip: 'ev_wrong_direction' },
  { match: /fastest hai \(~\d+ min/i, clip: 'saathi_transport' },
  { match: /Chai \+ bun ₹15/i, clip: 'saathi_chai' },
  { match: /Main road \d+ min \(-10E\)/i, clip: 'saathi_lastleg' },
  { match: /Energy 25 se neeche gayi|min bache hain! Expensive ho/i, clip: 'saathi_general' },
];

export function resolveNpcFallbackClip(
  npcId: NpcId,
  mood?: NpcMood,
  clipHint?: string,
): string | null {
  if (clipHint) {
    return clipHint;
  }
  switch (npcId) {
    case 'raju':
      if (mood === 'happy') return 'raju_accept_generic';
      if (mood === 'annoyed') return 'raju_annoyed';
      return 'raju_counter_hint';
    case 'rohan':
      return 'rohan_call';
    case 'sharma':
      return mood === 'neutral' ? 'sharma_shortcut_dry' : 'sharma_intro';
    case 'kaka':
      if (mood === 'happy') return 'kaka_help';
      if (mood === 'worried') return 'kaka_ignore';
      return 'kaka_intro';
    case 'yadav':
      if (mood === 'happy') return 'yadav_on_time';
      return 'yadav_plea_rejected';
    case 'saathi':
      return 'saathi_general';
    case 'narrator':
      return 'narrator_alarm';
  }
}

export function findPreRenderedClip(
  text: string,
  npcId?: NpcId,
  options?: SpeakOptions,
): string | null {
  const trimmed = text.trim();
  const exact = EXACT_CLIP_MAP[trimmed];
  if (exact) return `/audio/voices/${exact}.mp3`;
  for (const entry of PATTERN_CLIPS) {
    if (entry.match.test(trimmed)) {
      return `/audio/voices/${entry.clip}.mp3`;
    }
  }
  // If no exact/pattern match (e.g. live Groq AI reply or ending recap), use the matching
  // neural Indian male fallback clip so Hindi/Hinglish never gets mangled by US speechSynthesis.
  if (npcId && (!hasIndianMaleBrowserVoice() || options?.clipHint?.startsWith('ending_'))) {
    const fallback = resolveNpcFallbackClip(npcId, options?.mood, options?.clipHint);
    if (fallback) return `/audio/voices/${fallback}.mp3`;
  }
  return null;
}

let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesReady = false;
let activeAudio: HTMLAudioElement | null = null;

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

// Strictly Indian English / Hindi MALE voices first; penalize female voices heavily.
const INDIAN_MALE_HINT = /prabhat|ravi|madhur|rishi|hemant/i;
const MALE_HINT = /male|prabhat|ravi|madhur|rishi|hemant|david|mark|george|daniel|guy|ryan|andrew|brian/i;
const FEMALE_HINT = /female|zira|heera|neerja|swara|kalpana|priya|aditi|samantha|veena|lekha|aria|sonia|jenny|cortana|hazel|susan/i;

function scoreMaleIndianVoice(v: SpeechSynthesisVoice): number {
  const lang = v.lang.toLowerCase();
  const name = v.name;
  let s = 0;

  if (lang === 'en-in') s += 120;
  else if (lang.startsWith('hi')) s += 105;
  else if (lang.includes('-in')) s += 90;
  else if (lang.startsWith('en-gb')) s += 24;
  else if (lang.startsWith('en-us')) s += 12;
  else if (lang.startsWith('en')) s += 8;

  if (/natural|neural|online|google/i.test(name)) s += 20;
  if (INDIAN_MALE_HINT.test(name)) s += 45;
  if (MALE_HINT.test(name)) s += 30;
  if (FEMALE_HINT.test(name)) s -= 150;

  return s;
}

export function hasIndianMaleBrowserVoice(): boolean {
  if (typeof window === 'undefined') return false;
  if (!voicesReady) refreshVoices();
  return cachedVoices.some((v) => {
    const lang = v.lang.toLowerCase();
    return (lang === 'en-in' || lang.startsWith('hi') || lang.includes('-in')) && !FEMALE_HINT.test(v.name);
  });
}

function pickMaleIndianVoice(npcId: NpcId): SpeechSynthesisVoice | null {
  if (!voicesReady) refreshVoices();
  if (cachedVoices.length === 0) return null;

  const ranked = [...cachedVoices].sort((a, b) => scoreMaleIndianVoice(b) - scoreMaleIndianVoice(a));
  const bestScore = ranked[0] ? scoreMaleIndianVoice(ranked[0]) : -999;
  const goodPool = ranked.filter((v) => scoreMaleIndianVoice(v) >= bestScore - 18 && !FEMALE_HINT.test(v.name));
  if (goodPool.length === 0) return ranked[0] ?? null;

  const offsetMap: Record<NpcId, number> = {
    raju: 0,
    rohan: 1,
    sharma: 2,
    kaka: 3,
    yadav: 4,
    saathi: 0,
    narrator: 1,
  };
  return goodPool[offsetMap[npcId] % goodPool.length] ?? goodPool[0] ?? null;
}

export function stopSpeaking(): void {
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // Ignore audio teardown errors
    }
    activeAudio = null;
  }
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

function speakWithBrowserSynth(npcId: NpcId, text: string): void {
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
    const voice = pickMaleIndianVoice(npcId);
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

/**
 * Speak a character line:
 *  1. Plays exact/pattern-matched pre-rendered neural Indian MALE MP3 clip.
 *  2. For dynamic AI lines, uses browser speechSynthesis ONLY if a real Indian male voice
 *     is installed; otherwise plays that character's matching neural Indian MALE MP3 clip
 *     so US David never mangles Hindi/Hinglish.
 */
export function speakNpcLine(
  npcId: NpcId,
  text: string,
  options?: SpeakOptions,
): void {
  if (typeof window === 'undefined') return;
  if (!options?.force && getAudioPrefs().ttsMuted) return;
  if (isPlaceholderLine(text)) return;

  stopSpeaking();

  const clipUrl = findPreRenderedClip(text, npcId, options);
  if (clipUrl) {
    try {
      const audio = new Audio(clipUrl);
      audio.volume = VOICE_PROFILES[npcId].volume;
      activeAudio = audio;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          if (activeAudio === audio) activeAudio = null;
          if (hasIndianMaleBrowserVoice()) {
            speakWithBrowserSynth(npcId, text);
          }
        });
      }
      return;
    } catch {
      // Fall through to browser synthesis only if Indian male voice exists
    }
  }

  if (hasIndianMaleBrowserVoice()) {
    speakWithBrowserSynth(npcId, text);
  }
}

subscribeAudioPrefs((prefs) => {
  if (prefs.ttsMuted) {
    stopSpeaking();
  }
});
