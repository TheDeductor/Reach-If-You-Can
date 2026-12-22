import { describe, expect, it } from 'vitest';
import {
  getChaiFallback,
  getEventFallbackNarration,
  getKakaFallback,
  getRajuFallback,
  getRajuIntroLine,
  getRajuWalkAwayLine,
  getRohanCallFallback,
  getYadavFallback,
} from '../data/fallbacks';
import { EventId } from '../game/state';
import { EXACT_CLIP_MAP, PATTERN_CLIPS, findPreRenderedClip, resolveNpcFallbackClip } from './tts';

const VOICE_FILES = new Set(
  Object.keys(import.meta.glob('../../public/audio/voices/*.mp3')).map((p) =>
    p.slice(p.lastIndexOf('/') + 1),
  ),
);

function assertClipExists(url: string | null, context: string) {
  expect(url, `missing clip for ${context}`).toBeTruthy();
  const filename = url!.replace(/^\/audio\/voices\//, '');
  expect(VOICE_FILES.has(filename), `file not found: ${filename} (${context})`).toBe(true);
}

describe('Indian male neural TTS coverage', () => {
  it('has real MP3 files for every exact and pattern clip mapping', () => {
    for (const [text, clip] of Object.entries(EXACT_CLIP_MAP)) {
      expect(VOICE_FILES.has(`${clip}.mp3`), `exact: ${clip} for "${text}"`).toBe(true);
    }
    for (const entry of PATTERN_CLIPS) {
      expect(VOICE_FILES.has(`${entry.clip}.mp3`), `pattern: ${entry.clip}`).toBe(true);
    }
  });

  it('maps every scripted NPC fallback and complication event to a real MP3 clip', () => {
    assertClipExists(findPreRenderedClip(getRajuIntroLine(), 'raju'), 'raju intro');
    assertClipExists(findPreRenderedClip(getRajuWalkAwayLine(), 'raju'), 'raju walk away');
    for (const d of ['accept', 'counter', 'annoyed', 'final'] as const) {
      assertClipExists(findPreRenderedClip(getRajuFallback(d, 120).reply, 'raju'), `raju ${d}`);
    }
    assertClipExists(findPreRenderedClip(getRohanCallFallback(), 'rohan'), 'rohan call');
    assertClipExists(findPreRenderedClip(getChaiFallback('intro', false), 'sharma'), 'sharma intro');
    assertClipExists(findPreRenderedClip(getChaiFallback('bought', false), 'sharma'), 'sharma bought');
    assertClipExists(findPreRenderedClip(getChaiFallback('shortcut', false), 'sharma'), 'sharma shortcut dry');
    assertClipExists(findPreRenderedClip(getChaiFallback('shortcut', true), 'sharma'), 'sharma shortcut rain');
    for (const a of ['intro', 'help', 'ignore'] as const) {
      assertClipExists(findPreRenderedClip(getKakaFallback(a), 'kaka'), `kaka ${a}`);
    }
    for (const s of ['on_time', 'kaka_saves', 'needs_plea', 'plea_rejected', 'too_late'] as const) {
      assertClipExists(findPreRenderedClip(getYadavFallback(s), 'yadav'), `yadav ${s}`);
    }
    const events: EventId[] = [
      'bus_breakdown',
      'rail_crossing',
      'fuel_low',
      'sudden_rain',
      'crossing_jam',
      'wrong_direction',
    ];
    for (const ev of events) {
      assertClipExists(findPreRenderedClip(getEventFallbackNarration(ev, []), 'narrator'), `event ${ev}`);
    }
  });

  it('maps every ending recap, Saathi phase, and dynamic NPC mood to a real MP3 clip', () => {
    for (const ending of [
      'full_marks_timing',
      'mehenga_din',
      'bas_pahunch_gaye',
      'kisi_ne_yaad_rakha',
      'gate_band',
    ]) {
      const clip = resolveNpcFallbackClip('narrator', 'neutral', `ending_${ending}`);
      expect(VOICE_FILES.has(`${clip}.mp3`), `ending ${ending}`).toBe(true);
    }
    for (const saathi of ['saathi_transport', 'saathi_chai', 'saathi_lastleg', 'saathi_general']) {
      expect(VOICE_FILES.has(`${saathi}.mp3`), saathi).toBe(true);
    }
    assertClipExists(findPreRenderedClip('Random Groq Hinglish line', 'raju', { mood: 'annoyed' }), 'dynamic raju');
    assertClipExists(findPreRenderedClip('Random Groq Hinglish line', 'kaka', { mood: 'happy' }), 'dynamic kaka');
    assertClipExists(findPreRenderedClip('Random Groq Hinglish line', 'yadav', { mood: 'strict' }), 'dynamic yadav');
    assertClipExists(findPreRenderedClip('Random Groq Hinglish line', 'saathi'), 'dynamic saathi');
  });
});
